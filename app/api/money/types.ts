import { InferUITools, UIDataTypes, UIMessage } from "ai";
import { tools } from "./tools";

export type MoneyTools = InferUITools<typeof tools>;

export type MoneyUIMessage = UIMessage<never, UIDataTypes, MoneyTools>;
