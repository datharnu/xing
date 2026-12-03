import Console from "./console";
import journal from "../../deployments/xlayer-demo.json";

const demo = {
  account: journal.steps.verifiedDemo.account,
  anomaly: journal.steps["request:anomaly"].receipt.transactionHash,
};

export default function Page() {
  return <Console demo={demo} />;
}
