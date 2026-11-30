import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Upload } from '../pages/Upload';
import { sendPostRequestToServer } from '../utils/utilities';

// colorthief is only used once an image is chosen, so a stub is enough to import the real Upload.
jest.mock('colorthief', () => function ColorThief(){ return { getColor : () => [0, 0, 0] }; });
jest.mock('../utils/utilities', () => ({
  ...jest.requireActual('../utils/utilities'),
  loggedIn: () => true,
  sendPostRequestToServer: jest.fn()
}));

describe("the real Upload with a Hardcover prefill", () => {
  it("renders the prefilled book without a Goodreads id", () => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()}
      prefill={{ book_id : "", hardcover_book_id : 77, title : "Project Hail Mary", author : "Andy Weir", pubDate : "2021", isbn : "", isbn13 : "" } as any}/>);
    expect(screen.getByDisplayValue("Project Hail Mary")).toBeDisabled();
    expect(screen.getByDisplayValue("Andy Weir")).toBeDisabled();
    expect(screen.getByDisplayValue("2021")).toBeDisabled();
  });
});

describe("Upload spine dimensions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const editDimensions = (value: string) => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()} foundBook={{
      book_id: "", hardcover_book_id: 77, title: "Project Hail Mary", author: "Andy Weir",
      upload_id: "upload-1", dimensions: "6 x 1.18 x 9", fileName: "spine.jpg", submitter: "reader",
    }}/>);
    const input = screen.getByPlaceholderText(/book dimensions/);
    fireEvent.change(input, {target: {value}});
    fireEvent.click(screen.getByRole("button", {name: "Save Changes"}));
    return input;
  };

  it.each([
    ["empty input", ""],
    ["two measurements", "6 x 9"],
    ["a unit suffix", "6 x 1.18 x 9 inches"],
    ["four measurements", "6 x 1.18 x 9 x 10"],
    ["repeated decimal points", "6 x 1..18 x 9"],
    ["a zero measurement", "6 x 0 x 9"],
    ["a negative measurement", "6 x -1 x 9"],
    ["a non-finite measurement", `${"9".repeat(310)} x 1 x 9`],
  ])("blocks the request for %s", (_description, value) => {
    expect(editDimensions(value)).toHaveClass("bs_failed_input");
    expect(sendPostRequestToServer).not.toHaveBeenCalled();
  });

  it("submits three positive dimensions with decimal values, mixed separators and spaces", () => {
    const dimensions = " 6 X .75 x 9.25 ";
    expect(editDimensions(dimensions)).not.toHaveClass("bs_failed_input");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      dimensions, keep_upload: true,
    }), expect.any(Function));
  });
});
