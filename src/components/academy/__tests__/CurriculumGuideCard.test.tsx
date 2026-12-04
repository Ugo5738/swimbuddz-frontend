import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { CurriculumGuideCard } from "../CurriculumGuideCard";

describe("CurriculumGuideCard", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("switches across all 3 guide tabs and persists collapse state in localStorage", () => {
    render(<CurriculumGuideCard defaultTab="blocks" />);

    // Default tab shows block pipeline and glossary
    expect(screen.getByText(/how swimbuddz v2 curriculum works/i)).toBeInTheDocument();
    expect(screen.getByText(/remedial drill mapping/i)).toBeInTheDocument();

    // Switch to 3 Track Toolkits & Recipes tab
    fireEvent.click(screen.getByRole("tab", { name: /3 track toolkits/i }));
    expect(screen.getByText(/ready-to-stack programme recipes/i)).toBeInTheDocument();
    expect(screen.getByText(/MOD-COACH-L1-FOUNDATIONS/)).toBeInTheDocument();

    // Switch to Create & Launch Steps tab
    fireEvent.click(screen.getByRole("tab", { name: /create & launch steps/i }));
    expect(screen.getByText(/stack modules onto the programme/i)).toBeInTheDocument();

    // Hide guide -> stores preference -> Show quick guide reopens
    fireEvent.click(screen.getByRole("button", { name: /hide guide/i }));
    expect(
      window.localStorage.getItem("swimbuddz:academy-v2-guide-collapsed:v1"),
    ).toBe("1");
    expect(screen.getByRole("button", { name: /show quick guide/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /show quick guide/i }));
    expect(
      window.localStorage.getItem("swimbuddz:academy-v2-guide-collapsed:v1"),
    ).toBe("0");
    expect(screen.getByText(/how swimbuddz v2 curriculum works/i)).toBeInTheDocument();
  });
});
