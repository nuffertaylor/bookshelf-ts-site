import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Profile } from '../pages/Profile';
import { sendGetRequestToServer, sendPostRequestToServer } from '../utils/utilities';

jest.mock('client-info', () => ({ getBrowser: () => ({ os: "test", name: "test" }) }), { virtual: true });
jest.mock('colorthief', () => jest.fn());
jest.mock('../utils/utilities', () => ({
  ...jest.requireActual('../utils/utilities'),
  sendGetRequestToServer: jest.fn(),
  sendPostRequestToServer: jest.fn(),
}));

const get = sendGetRequestToServer as jest.Mock;
const post = sendPostRequestToServer as jest.Mock;
const longTitle = "Atlas 051 The story behind the hidden lighthouse";
const atlasBooks = Array.from({ length: 51 }, (_, index) => ({
  upload_id: `upload-${index + 1}`,
  book_id: String(index + 1),
  title: index === 0 ? "The Atlas 001"
    : index === 50 ? longTitle : `Atlas ${String(index + 1).padStart(3, "0")}`,
  dimensions: "9 x 6 x 1",
  fileName: "spine.jpg",
  submitter: "reader",
}));
const books = [
  { ...atlasBooks[0], upload_id: "other", title: "Zebra" },
  { ...atlasBooks[0], upload_id: "maps", title: "Book of Maps", author: "Mixed Atlas Author" },
  ...atlasBooks.slice().reverse(),
];
const success = (body: unknown) => JSON.stringify({ statusCode: 200, body });
const toggle = () => screen.getByRole("button", { name: "Your Spine Submissions" });
const loading = () => screen.getByRole("status", { name: "Loading spine submissions" });
const search = () => screen.getByRole("searchbox", { name: "Search spine submissions" });
const query = (value: string) => fireEvent.change(search(), { target: { value } });
const previous = () => screen.getByRole("button", { name: "Previous" });
const next = () => screen.getByRole("button", { name: "Next" });
const respond = (requestIndex: number, response: string) => act(() => {
  get.mock.calls[requestIndex][2](response);
});

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  document.cookie = "username=reader; path=/";
  document.cookie = "authtoken=test-token; path=/";
  render(<Profile widgetCallback={jest.fn()}/>);
});

afterEach(() => {
  for (const name of ["username", "authtoken"]) {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
  jest.restoreAllMocks();
});

it("loads once, sorts the list and pages before and after case-insensitive search", () => {
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(toggle());
  expect(get).toHaveBeenCalledWith("getbookspinesbysubmitter", "username=reader", expect.any(Function));
  expect(toggle()).toHaveAttribute("aria-expanded", "true");
  expect(loading().querySelector(".bs_loading")).toBeInTheDocument();
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "Spine submissions" })).not.toBeInTheDocument();
  fireEvent.click(toggle());
  fireEvent.click(toggle());
  expect(get).toHaveBeenCalledTimes(1);
  respond(0, success(books));

  const rows = () => within(screen.getByRole("list", { name: "Spine submissions" })).getAllByRole("button");
  expect(rows().map(row => row.textContent)).toEqual(atlasBooks.slice(0, 50).map(book => book.title));
  expect(screen.getByRole("status")).toHaveTextContent("1–50 of 53");
  expect(previous()).toBeDisabled();
  fireEvent.click(next());
  expect(rows().map(row => row.getAttribute("title"))).toEqual([longTitle, "Book of Maps", "Zebra"]);
  expect(screen.getByRole("status")).toHaveTextContent("51–53 of 53");
  expect(next()).toBeDisabled();
  fireEvent.click(previous());
  expect(screen.getByRole("status")).toHaveTextContent("1–50 of 53");

  query("  aTLaS  ");
  fireEvent.click(next());
  fireEvent.click(toggle());
  fireEvent.click(toggle());
  expect(search()).toHaveValue("  aTLaS  ");
  expect(screen.getByRole("status")).toHaveTextContent("51–52 of 52");

  query("Atlas 0");
  expect(screen.getByRole("status")).toHaveTextContent("1–50 of 51");
  fireEvent.click(next());
  query("");
  expect(screen.getByRole("status")).toHaveTextContent("1–50 of 53");

  query("  LiGhThOuSe  ");
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toHaveAccessibleName(longTitle);
  expect(rows()[0]).toHaveTextContent(/^Atlas 051 The story behind \.\.\.$/);
  query("  mIXeD  ");
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toHaveAccessibleName("Book of Maps");
  expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Previous" })).not.toBeInTheDocument();

  query("unknown");
  expect(screen.getByRole("status")).toHaveTextContent("No spine submissions match your search.");
  expect(get).toHaveBeenCalledTimes(1);
});

it("caches an empty response and keeps search available", () => {
  fireEvent.click(toggle());
  respond(0, success([]));
  fireEvent.click(toggle());
  fireEvent.click(toggle());
  query("Atlas");
  expect(screen.getByRole("status")).toHaveTextContent("You haven't submitted any book spine images.");
  expect(get).toHaveBeenCalledTimes(1);
});

it.each([
  JSON.stringify({ statusCode: 500 }),
  "not JSON",
  success({}),
  success([{ upload_id: "invalid" }]),
  success([{ ...atlasBooks[0], fileName: undefined }]),
  success([{ ...atlasBooks[0], fileName: " " }]),
  success([{ ...atlasBooks[0], fileName: {} }]),
])("offers an inline retry after a failed or malformed response (%s)", response => {
  fireEvent.click(toggle());
  respond(0, response);
  expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong loading your spine submissions.");
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(get).toHaveBeenCalledTimes(2);
  expect(loading()).toBeInTheDocument();
  respond(1, success(books));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("1–50 of 53");
});

it("restores the filtered page and scroll from Upload and refreshes once after a save", () => {
  const scrollTo = jest.spyOn(window, "scrollTo").mockImplementation(() => {});
  const scrollY = Object.getOwnPropertyDescriptor(window, "scrollY")!;
  Object.defineProperty(window, "scrollY", { ...scrollY, value: 830 });
  try {
    fireEvent.click(toggle());
    respond(0, success(books));
    query("  AtLaS 0 ");
    fireEvent.click(next());
    const row = screen.getByRole("button", { name: longTitle });
    row.focus();
    userEvent.keyboard("{Enter}");
    expect(screen.getByPlaceholderText("title")).toHaveValue(longTitle);
    screen.getByRole("button", { name: "Back" }).focus();
    userEvent.keyboard("{Enter}");
    expect(search()).toHaveValue("  AtLaS 0 ");
    expect(screen.getByRole("status")).toHaveTextContent("51–51 of 51");
    expect(row).toHaveFocus();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 830);
    expect(get).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: longTitle }));
    fireEvent.change(screen.getByPlaceholderText("title"), { target: { value: "Guide to Lighthouses" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(post).toHaveBeenCalledWith("spine", expect.objectContaining({ upload_id: "upload-51" }), expect.any(Function));
    scrollTo.mockClear();
    act(() => post.mock.calls[0][2](success({ upload_id: ["replacement"], already_uploaded: false })));
    expect(get).toHaveBeenCalledTimes(2);
    expect(loading()).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
    const edited = { ...atlasBooks[50], upload_id: "replacement", title: "Guide to Lighthouses" };
    respond(1, success(books.map(book => book.upload_id === "upload-51" ? edited : book)));
    expect(scrollTo).toHaveBeenCalledWith(0, 830);
    expect(search()).toHaveValue("  AtLaS 0 ");
    expect(screen.getByRole("status")).toHaveTextContent("1–50 of 50");
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    query("Guide to Lighthouses");
    expect(screen.getByRole("button", { name: edited.title })).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
  } finally {
    Object.defineProperty(window, "scrollY", scrollY);
  }
});

it("keeps cached rows read-only after a failed refresh until Retry loads the new upload ID", () => {
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
  const book = atlasBooks[0];
  fireEvent.click(toggle());
  respond(0, success([book]));
  const row = () => screen.getByRole("button", { name: book.title });
  fireEvent.click(row());
  fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
  const updated = { ...book, upload_id: "replacement" };
  act(() => post.mock.calls[0][2](success({ upload_id: [updated.upload_id], already_uploaded: false })));
  respond(1, JSON.stringify({ statusCode: 500 }));

  expect(row()).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent("Retry to edit your submissions.");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(loading()).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: book.title })).not.toBeInTheDocument();
  respond(2, success([updated]));

  expect(row()).toBeEnabled();
  fireEvent.click(row());
  fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
  expect(post).toHaveBeenLastCalledWith("spine", expect.objectContaining({ upload_id: updated.upload_id }), expect.any(Function));
});
