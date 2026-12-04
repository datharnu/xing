// Later receipts are documented in README.md and docs/separate-recipient.md.
// The published TapeKit selector covers the earlier journal scenarios only.
export const separateRecipientPayment = {
  request: { requestId: "10", title: "Request #10 · Separate-recipient request", hash: "0x620879f285d850e3444a28b70df45ec1bfce1ddcc4165a532ea29dc6c2ac4686" },
  settlement: { title: "Request #10 · Separate-recipient settlement", hash: "0x746956919f408ef123ada256be9cdd27eea9eb5a5eab80ab6e489d966985e922" },
} as const;

export const separateRecipientAlert = "0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85";

export const laterDemoRecords = [
  { requestId: "8", title: "Request #8 · Hard limit blocked payment", hash: "0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a" },
  { requestId: "9", title: "Request #9 · Awaiting approval at submission", hash: "0xd415c5569062950a991c17ad08eb33145d7fff741e4e60d2e2103f80cede2b14" },
  separateRecipientPayment.request,
  separateRecipientPayment.settlement,
] as const;
