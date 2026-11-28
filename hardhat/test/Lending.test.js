import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

const YEAR = 365 * 24 * 60 * 60;
const eth = (value) => ethers.parseEther(value);

describe("LendingContract", function () {
  async function deployFixture() {
    const [owner, borrower, other] = await ethers.getSigners();

    const token = await ethers.deployContract("GroupCollateralToken");
    const lending = await ethers.deployContract("LendingContract", [token]);

    await token.transfer(borrower, eth("50000"));
    await lending.fundPool({ value: eth("10") });
    await token.connect(borrower).approve(lending, eth("10000"));

    return { owner, borrower, other, token, lending };
  }

  async function depositedFixture() {
    const ctx = await deployFixture();
    await ctx.lending.connect(ctx.borrower).depositCollateral(eth("10000"));
    return ctx;
  }

  async function borrowedFixture() {
    const ctx = await depositedFixture();
    await ctx.lending.connect(ctx.borrower).borrowETH(eth("0.5"));
    const loan = await ctx.lending.loans(ctx.borrower);
    return { ...ctx, startTime: Number(loan.startTime) };
  }

  describe("deployment", function () {
    it("mints 10,000,000 GCOL to the deployer", async function () {
      const { token, owner } = await networkHelpers.loadFixture(deployFixture);
      expect(await token.totalSupply()).to.equal(eth("10000000"));
      expect(await token.balanceOf(owner)).to.equal(eth("9950000"));
    });

    it("records the deployer as owner and the token as collateral", async function () {
      const { lending, token, owner } = await networkHelpers.loadFixture(deployFixture);
      expect(await lending.owner()).to.equal(owner.address);
      expect(await lending.collateralToken()).to.equal(await token.getAddress());
    });
  });

  describe("depositCollateral", function () {
    it("records the deposit and pulls the tokens", async function () {
      const { lending, token, borrower } = await networkHelpers.loadFixture(deployFixture);

      await expect(lending.connect(borrower).depositCollateral(eth("10000")))
        .to.emit(lending, "CollateralDeposited")
        .withArgs(borrower.address, eth("10000"));

      const loan = await lending.loans(borrower);
      expect(loan.collateralAmount).to.equal(eth("10000"));
      expect(await token.balanceOf(lending)).to.equal(eth("10000"));
    });

    it("reverts on a zero amount", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(deployFixture);
      await expect(lending.connect(borrower).depositCollateral(0)).to.be.revertedWith(
        "Amount is zero",
      );
    });
  });

  describe("borrowETH", function () {
    it("caps the loan at 66% of collateral value", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(depositedFixture);
      // 10,000 GCOL = 1 ETH at the fixed price, so the cap is 0.66 ETH.
      expect(await lending.maxBorrow(borrower)).to.equal(eth("0.66"));
    });

    it("sends the borrowed ETH and records the loan", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(depositedFixture);

      await expect(lending.connect(borrower).borrowETH(eth("0.66"))).to.changeEtherBalances(
        ethers,
        [borrower, lending],
        [eth("0.66"), -eth("0.66")],
      );

      const loan = await lending.loans(borrower);
      expect(loan.borrowedETH).to.equal(eth("0.66"));
    });

    it("reverts above the max LTV", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(depositedFixture);
      await expect(lending.connect(borrower).borrowETH(eth("0.66") + 1n)).to.be.revertedWith(
        "Exceeds max LTV",
      );
    });

    it("reverts while a loan is already open", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(borrowedFixture);
      await expect(lending.connect(borrower).borrowETH(eth("0.1"))).to.be.revertedWith(
        "Repay existing loan first",
      );
    });

    it("reverts when the pool is short of ETH", async function () {
      const { lending, owner, borrower } = await networkHelpers.loadFixture(depositedFixture);
      await lending.connect(owner).withdrawLiquidity(eth("9.9"));
      await expect(lending.connect(borrower).borrowETH(eth("0.5"))).to.be.revertedWith(
        "Not enough liquidity in pool",
      );
    });
  });

  describe("amountDue", function () {
    it("is zero without a loan", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(depositedFixture);
      expect(await lending.amountDue(borrower)).to.equal(0n);
    });

    it("adds 5% simple interest after one year", async function () {
      const { lending, borrower, startTime } = await networkHelpers.loadFixture(borrowedFixture);
      await networkHelpers.time.increaseTo(startTime + YEAR);
      expect(await lending.amountDue(borrower)).to.equal(eth("0.525"));
    });

    it("accrues pro rata within the year", async function () {
      const { lending, borrower, startTime } = await networkHelpers.loadFixture(borrowedFixture);
      await networkHelpers.time.increaseTo(startTime + YEAR / 2);
      expect(await lending.amountDue(borrower)).to.equal(eth("0.5125"));
    });
  });

  describe("repayLoan", function () {
    it("reverts without an open loan", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(depositedFixture);
      await expect(lending.connect(borrower).repayLoan({ value: 1n })).to.be.revertedWith(
        "No active loan",
      );
    });

    it("reverts when less than the amount due is sent", async function () {
      const { lending, borrower, startTime } = await networkHelpers.loadFixture(borrowedFixture);
      await networkHelpers.time.setNextBlockTimestamp(startTime + YEAR);
      await expect(lending.connect(borrower).repayLoan({ value: eth("0.5") })).to.be.revertedWith(
        "Insufficient repayment",
      );
    });

    it("keeps only the amount due and refunds the rest", async function () {
      const { lending, borrower, startTime } = await networkHelpers.loadFixture(borrowedFixture);
      await networkHelpers.time.setNextBlockTimestamp(startTime + YEAR);

      await expect(lending.connect(borrower).repayLoan({ value: eth("1") })).to.changeEtherBalances(
        ethers,
        [borrower, lending],
        [-eth("0.525"), eth("0.525")],
      );
    });

    it("clears the loan and reports principal and interest", async function () {
      const { lending, borrower, startTime } = await networkHelpers.loadFixture(borrowedFixture);
      await networkHelpers.time.setNextBlockTimestamp(startTime + YEAR);

      await expect(lending.connect(borrower).repayLoan({ value: eth("0.525") }))
        .to.emit(lending, "LoanRepaid")
        .withArgs(borrower.address, eth("0.5"), eth("0.025"));

      const loan = await lending.loans(borrower);
      expect(loan.borrowedETH).to.equal(0n);
      expect(await lending.amountDue(borrower)).to.equal(0n);
    });
  });

  describe("withdrawCollateral", function () {
    it("reverts while a loan is open", async function () {
      const { lending, borrower } = await networkHelpers.loadFixture(borrowedFixture);
      await expect(lending.connect(borrower).withdrawCollateral()).to.be.revertedWith(
        "Repay loan first",
      );
    });

    it("returns all collateral once the loan is repaid", async function () {
      const { lending, token, borrower } = await networkHelpers.loadFixture(borrowedFixture);
      await lending.connect(borrower).repayLoan({ value: eth("0.6") });

      await expect(lending.connect(borrower).withdrawCollateral()).to.changeTokenBalances(
        ethers,
        token,
        [borrower, lending],
        [eth("10000"), -eth("10000")],
      );
    });

    it("reverts with nothing deposited", async function () {
      const { lending, other } = await networkHelpers.loadFixture(deployFixture);
      await expect(lending.connect(other).withdrawCollateral()).to.be.revertedWith(
        "No collateral deposited",
      );
    });
  });

  describe("pool liquidity", function () {
    it("accepts funding through fundPool and plain transfers", async function () {
      const { lending, other } = await networkHelpers.loadFixture(deployFixture);

      await expect(lending.connect(other).fundPool({ value: eth("1") }))
        .to.emit(lending, "PoolFunded")
        .withArgs(other.address, eth("1"));

      await expect(other.sendTransaction({ to: lending, value: eth("1") }))
        .to.emit(lending, "PoolFunded")
        .withArgs(other.address, eth("1"));

      expect(await ethers.provider.getBalance(lending)).to.equal(eth("12"));
    });

    it("lets only the owner withdraw idle ETH", async function () {
      const { lending, owner, other } = await networkHelpers.loadFixture(deployFixture);

      await expect(lending.connect(other).withdrawLiquidity(eth("1"))).to.be.revertedWith(
        "Not owner",
      );
      await expect(lending.connect(owner).withdrawLiquidity(eth("4"))).to.changeEtherBalances(
        ethers,
        [owner, lending],
        [eth("4"), -eth("4")],
      );
    });

    it("reverts when the owner asks for more than the pool holds", async function () {
      const { lending, owner } = await networkHelpers.loadFixture(deployFixture);
      await expect(lending.connect(owner).withdrawLiquidity(eth("11"))).to.be.revertedWith(
        "Not enough liquidity in pool",
      );
    });
  });
});
