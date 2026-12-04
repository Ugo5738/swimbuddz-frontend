import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HelpTip } from "../HelpTip";

describe("HelpTip", () => {
  it("opens on hover and click, displays title/description/example/tip, and closes on Escape or close button", () => {
    render(
      <HelpTip
        title="Modules (Stackable Chapters)"
        description="Bundles lessons, milestones, and quizzes."
        example="MOD-BEG-S3-HEAD-ROTATION"
        tip="Stack modules in any sequence."
      />,
    );

    const trigger = screen.getByRole("button", {
      name: /learn about modules/i,
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Hover opens popover
    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/bundles lessons, milestones, and quizzes/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/MOD-BEG-S3-HEAD-ROTATION/)).toBeInTheDocument();
    expect(screen.getByText(/stack modules in any sequence/i)).toBeInTheDocument();

    // Click pins it open and close button dismisses it
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close help popover/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Click reopens and Escape closes it
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stops click propagation so parent clickable controls are not triggered", () => {
    let parentClicked = false;
    render(
      <div
        onClick={() => {
          parentClicked = true;
        }}
      >
        <HelpTip title="Drill" description="Single repeatable exercise." />
      </div>,
    );

    fireEvent.click(screen.getByRole("button", { name: /learn about drill/i }));
    expect(parentClicked).toBe(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
