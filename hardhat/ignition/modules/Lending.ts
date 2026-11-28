import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("LendingModule", (m) => {
  const token = m.contract("GroupCollateralToken");
  const lending = m.contract("LendingContract", [token]);

  return { token, lending };
});
