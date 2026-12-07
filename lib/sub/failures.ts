export type SubFailureReason =
  | "timeout"
  | "status"
  | "oversize"
  | "network"
  | "invalid"
  | "unconfigured";

/** 失败原因只允许枚举。message 也是这个枚举，避免把上游地址带进日志。 */
export class SubFailure extends Error {
  readonly reason: SubFailureReason;

  constructor(reason: SubFailureReason) {
    super(reason);
    this.name = "SubFailure";
    this.reason = reason;
  }
}

export function failureStatus(reason: SubFailureReason): 502 | 504 {
  return reason === "timeout" ? 504 : 502;
}
