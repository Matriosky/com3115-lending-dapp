// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title GroupCollateralToken (GCOL) - test collateral token for the COM3115 lending dApp.
/// @notice Fixed supply of 10,000,000 GCOL minted to the deployer.
contract GroupCollateralToken is ERC20 {
    constructor() ERC20("COM3115 Collateral", "GCOL") {
        _mint(msg.sender, 10_000_000 * 10 ** decimals());
    }
}
