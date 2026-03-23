import { ToolSet } from "ai";

export function getToolsRequiringConfirmation<T extends ToolSet>(
  tools: T,
): string[] {
  return (Object.keys(tools) as (keyof T)[]).filter((key) => {
    const maybeTool = tools[key];
    return maybeTool.needsApproval != null;
  }) as string[];
}
