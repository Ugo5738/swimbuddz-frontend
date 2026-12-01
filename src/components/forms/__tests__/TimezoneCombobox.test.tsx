import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TimezoneCombobox } from "../TimezoneCombobox";

describe("TimezoneCombobox", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("offers the detected zone and Nigeria without changing the saved zone", async () => {
    const resolvedOptions = new Intl.DateTimeFormat().resolvedOptions();
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
      .mockReturnValue({ ...resolvedOptions, timeZone: "Europe/London" });
    const onChange = vi.fn();
    render(<TimezoneCombobox label="Time zone" value="Africa/Accra" onChange={onChange} />);

    const shortcut = await screen.findByRole("button", { name: /Use device time zone/ });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.focus(screen.getByRole("combobox"));
    const options = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(options[0]).toHaveTextContent("Europe/London");
    expect(options[1]).toHaveTextContent("Nigeria (Africa/Lagos)");
    fireEvent.click(shortcut);
    expect(onChange).toHaveBeenCalledWith("Europe/London");
  });

  it("searches by city or country and only saves a selected zone", () => {
    const onChange = vi.fn();
    render(<TimezoneCombobox label="Time zone" value="" onChange={onChange} required />);
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "new york" } });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("option", { name: /New York/ })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "Nigeria" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("Africa/Lagos");
  });

  it("supports global country/abbreviation aliases, UTC offsets, and 1-tap clear", () => {
    const onChange = vi.fn();
    render(
      <TimezoneCombobox
        label="Time zone"
        value="Africa/Lagos"
        onChange={onChange}
      />,
    );
    const input = screen.getByRole("combobox");
    const clearBtn = screen.getByRole("button", {
      name: "Clear time zone search",
    });

    fireEvent.click(clearBtn);
    expect(input).toHaveValue("");

    fireEvent.change(input, { target: { value: "UK" } });
    const ukOption = screen.getByRole("option", { name: /Europe\/London/ });
    expect(ukOption).toHaveTextContent(/UTC/);

    fireEvent.change(input, { target: { value: "EST" } });
    expect(
      screen.getByRole("option", { name: /America\/New_York/ }),
    ).toBeInTheDocument();
  });
});
