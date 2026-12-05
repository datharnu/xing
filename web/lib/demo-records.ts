// Later receipts are documented in README.md and docs/separate-recipient.md.
// The published TapeKit selector covers the earlier journal scenarios only.
export const separateRecipientPayment = {
  request: { requestId: "10", title: "Request #10 · Separate-recipient request", hash: "0x620879f285d850e3444a28b70df45ec1bfce1ddcc4165a532ea29dc6c2ac4686" },
  settlement: { title: "Request #10 · Separate-recipient settlement", hash: "0x746956919f408ef123ada256be9cdd27eea9eb5a5eab80ab6e489d966985e922" },
} as const;

export const separateRecipientAlert = "0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85";

export const phoneAlertPayment = {
  request: { requestId: "11", title: "Request #11 · Awaiting owner approval", hash: "0x8db0ae527fd614d4f42080ab44228523f41f9070a0a21440ceb51ac385b1e5dc" },
  settlement: { title: "Request #11 · Owner settlement with phone alerts", hash: "0xfd852fb3a00e88f062b4a5c431a87558101ed141105bb74417fe3036bb413930" },
} as const;
export const phoneAlertReceipts = {
  pending: "0xef12aa3d2a4c81a247f6f27db21869a8cfca416f618ed62c7347ccde295bfe11",
  settled: "0x5a273ac38b4e49bcd5d2c2c791375183a9c7210f564b8ebb9508fb7909b8f8da",
} as const;

export const laterDemoRecords = [
  { requestId: "8", title: "Request #8 · Hard limit blocked payment", hash: "0x85ad71c61e97501a2616c911fa3ca4af5c9dd1efd7d4508b33bd153af1b3d85a" },
  { requestId: "9", title: "Request #9 · Awaiting approval at submission", hash: "0xd415c5569062950a991c17ad08eb33145d7fff741e4e60d2e2103f80cede2b14" },
  separateRecipientPayment.request,
  separateRecipientPayment.settlement,
  phoneAlertPayment.request,
  phoneAlertPayment.settlement,
] as const;
