import { concatHex, keccak256 } from "viem";

/** @param {import("viem").Hex} ref @param {import("viem").Hex} payload */
export function tapeSendDigest(ref, payload) {
  return keccak256(concatHex([ref, keccak256(payload)]));
}
