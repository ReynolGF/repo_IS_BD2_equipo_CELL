import type { PanelTitleProps } from "../props/PanelTitleProps";

export function PanelTitle({ title, subtitle, action }: PanelTitleProps) {
  return (
    <div className="panel-heading flex items-start justify-between gap-3.5">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
