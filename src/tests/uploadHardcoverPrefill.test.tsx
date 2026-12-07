import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
      prefill={{ book_id : "", hardcover_book_id : 77, title : "Project Hail Mary", author : "Andy Weir", pubDate : "2021", isbn : "", isbn13 : "" }}/>);
    expect(screen.getByDisplayValue("Project Hail Mary")).toBeDisabled();
    expect(screen.getByDisplayValue("Andy Weir")).toBeDisabled();
    expect(screen.getByDisplayValue("2021")).toBeDisabled();
    expect(screen.getByPlaceholderText("genre")).toHaveValue("");
    expect(screen.getByPlaceholderText("genre")).toBeEnabled();
  });

  it("allows editing a genre prefilled for a book with a Goodreads id", () => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()}
      prefill={{ book_id : "77", title : "Project Hail Mary", author : "Andy Weir", genre : "Science Fiction" }}/>);
    expect(screen.getByPlaceholderText("genre")).toBeEnabled();
  });
});

describe("submitting a spine with Upload", () => {
  const book = {
    book_id: "", hardcover_book_id: 77, title: "Project Hail Mary", author: "Andy Weir",
  };
  const originalResizeObserver = window.ResizeObserver;
  beforeAll(() => {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });
  afterAll(() => {
    window.ResizeObserver = originalResizeObserver;
  });
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const editSpine = (dimensions = '6 x 1.18 x 9"') => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()} foundBook={{
      ...book, upload_id: "upload-1", dimensions, fileName: "spine.jpg", submitter: "reader",
    }}/>);
  };
  const heightInput = () => screen.getByRole("textbox", {name: "Book height"});
  const setHeight = (value: string) => fireEvent.change(heightInput(), {target: {value}});
  const setHeightUnit = (value: string) => {
    fireEvent.mouseDown(screen.getByRole("searchbox", {name: "Height units"}));
    fireEvent.mouseDown(screen.getByRole("option", {name: value}));
  };
  const clickSubmit = (name: string) => fireEvent.click(screen.getByRole("button", {name}));
  const image = () => screen.getByRole("img", {name: "Book spine preview"});
  const loadImage = (width: number, height: number) => {
    const preview = image();
    Object.defineProperties(preview, {
      naturalWidth: {value: width, configurable: true},
      naturalHeight: {value: height, configurable: true},
    });
    fireEvent.load(preview);
  };
  const chooseFile = async () => {
    const file = new File(["spine"], "spine.png", {type: "image/png"});
    fireEvent.change(screen.getByLabelText("Choose File"), {target: {files: [file]}});
    await waitFor(() => expect(image().getAttribute("src")).toMatch(/^data:image\/png/));
  };

  it.each([
    ["keeping", undefined, "Science Fiction"],
    ["replacing", "Adventure", "Adventure"],
    ["clearing", "", ""],
  ])("submits the genre after %s the Hardcover suggestion", async (_action, replacement, expected) => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()}
      prefill={{ ...book, genre : "Science Fiction" }}/>);
    const genre = screen.getByPlaceholderText("genre");
    expect(genre).toHaveValue("Science Fiction");
    expect(genre).toBeEnabled();
    if(replacement !== undefined) fireEvent.change(genre, {target: {value: replacement}});
    setHeight("9");
    await chooseFile();
    loadImage(120, 900);
    clickSubmit("Upload");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      hardcover_book_id: 77, genre: expected,
    }), expect.any(Function));
  });

  it.each([
    ["empty input", ""],
    ["multiple measurements", "6 x 9"],
    ["a unit suffix", "9 inches"],
    ["repeated decimal points", "9..25"],
    ["a zero measurement", "0"],
    ["a negative measurement", "-9"],
    ["a non-finite measurement", "9".repeat(310)],
  ])("blocks the request for %s", (_description, value) => {
    editSpine();
    setHeight(value);
    clickSubmit("Save Changes");
    expect(heightInput()).toHaveClass("bs_failed_input");
    expect(sendPostRequestToServer).not.toHaveBeenCalled();
  });

  it("prefills the stored height and preserves dimensions when saving the same image and height", () => {
    editSpine();
    expect(heightInput()).toHaveValue("9");
    setHeightUnit("mm");
    expect(heightInput()).toHaveValue("228.6");
    clickSubmit("Save Changes");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      dimensions: '6 x 1.18 x 9"', keep_upload: true, image: "empty",
    }), expect.any(Function));
  });

  it.each(["304.80", "305"])("preserves the original dimensions when editing a 12-inch spine to %s mm", value => {
    const dimensions = "7 x 1.18 x 12";
    editSpine(dimensions);
    setHeightUnit("mm");
    setHeight(value);
    clickSubmit("Save Changes");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      dimensions, keep_upload: true,
    }), expect.any(Function));
  });

  it("estimates thickness and depth from the entered height and new image", async () => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()} prefill={book}/>);
    setHeight(" 9.0 ");
    await chooseFile();
    clickSubmit("Upload");
    expect(sendPostRequestToServer).not.toHaveBeenCalled();

    loadImage(120, 900);
    expect(screen.getByText("Estimated spine thickness 1.2 in")).toBeInTheDocument();
    clickSubmit("Upload");
    const [, posted] = (sendPostRequestToServer as jest.Mock).mock.calls[0];
    expect(posted.dimensions.split(" x ").map(Number)).toEqual([9, 6, 1.2]);
    expect(posted.hardcover_book_id).toBe(77);
  });

  it("recalculates dimensions for a new height with the existing image", () => {
    editSpine();
    loadImage(150, 900);
    setHeight("9.02");
    clickSubmit("Save Changes");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      keep_upload: true, image: "empty",
    }), expect.any(Function));
    const [, posted] = (sendPostRequestToServer as jest.Mock).mock.calls[0];
    const [height, depth, thickness] = posted.dimensions.split(" x ").map(Number);
    expect(height).toBe(9.02);
    expect(depth).toBeCloseTo(9.02 * 2 / 3);
    expect(thickness).toBeCloseTo(9.02 / 6);
  });

  it("accepts metric height and submits all dimensions in inches", async () => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()} prefill={book}/>);
    setHeightUnit("mm");
    setHeight("228,6");
    await chooseFile();
    loadImage(120, 900);
    expect(screen.getByText("Estimated spine thickness 30.5 mm")).toBeInTheDocument();

    setHeightUnit("in");
    expect(heightInput()).toHaveValue("9");
    setHeightUnit("mm");
    expect(heightInput()).toHaveValue("228.6");
    clickSubmit("Upload");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      dimensions: "9 x 6 x 1.2",
    }), expect.any(Function));
  });

  it("uses the replacement image and keeps estimated depth at least as large as thickness", async () => {
    editSpine();
    loadImage(120, 900);
    await chooseFile();
    clickSubmit("Save Changes");
    expect(sendPostRequestToServer).not.toHaveBeenCalled();

    loadImage(700, 900);
    clickSubmit("Save Changes");
    expect(sendPostRequestToServer).toHaveBeenCalledWith("spine", expect.objectContaining({
      dimensions: "9 x 7 x 7", keep_upload: false, replace_img: true, upload_id: "upload-1",
    }), expect.any(Function));
  });

  it("blocks unreadable and landscape images when dimensions need to be calculated", async () => {
    render(<Upload widgetCallback={jest.fn()} originCallback={jest.fn()} prefill={book}/>);
    setHeight("9");
    await chooseFile();
    fireEvent.error(image());
    clickSubmit("Upload");
    expect(sendPostRequestToServer).not.toHaveBeenCalled();

    loadImage(900, 120);
    clickSubmit("Upload");
    expect(sendPostRequestToServer).not.toHaveBeenCalled();
  });
});
