import { fireEvent, render, screen } from '@testing-library/react';
import { SelectEdition } from '../pages/SelectEdition';
import { book, foundBook } from '../types/interfaces';
import { BookshelfRenderer } from '../utils/BookshelfRenderer';
import { sort_books_by_height } from '../utils/sorting';

jest.mock('../pages/Upload', () => ({ Upload: () => null }));

afterEach(() => {
  jest.restoreAllMocks();
});

it("assigns fake spine heights before sorting and renders at those heights", async () => {
  const matched = (title: string, height: number): foundBook => ({
    title, author: "An Author", book_id: title, upload_id: title, fileName: "spine.jpg",
    dimensions: `1 x 5 x ${height}`, submitter: "reader",
  });
  const found = [matched("Tall", 10), matched("Medium", 8)];
  const unfound: book[] = [
    {title: "Short fake", author: "An Author", book_id: "1"},
    {title: "Tall fake", author: "An Author", book_id: "2"},
  ];
  const widgetCallback = jest.fn();
  render(<SelectEdition found={found} foundOptions={found.map(book => [book])}
    unfound={unfound} source={{kind: "hardcover", shelf: "status:3"}} widgetCallback={widgetCallback}/>);

  const random = jest.spyOn(Math, "random").mockReturnValueOnce(0.25).mockReturnValueOnce(0.75);
  fireEvent.click(screen.getByRole("button", {name: "Save and Sort Your Books"}));
  random.mockRestore();

  const {booklist} = widgetCallback.mock.calls[1][0].props;
  const sorted = sort_books_by_height(booklist as book[]);
  expect(sorted.map(book => book.title)).toEqual(["Short fake", "Medium", "Tall fake", "Tall"]);
  expect(sorted[0].generatedSpineHeightInches).toBeCloseTo(7.15);
  expect(sorted[2].generatedSpineHeightInches).toBeCloseTo(8.45);

  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: jest.fn(), fillRect: jest.fn(), fillText: jest.fn(), translate: jest.fn(), rotate: jest.fn(),
    measureText: () => ({width: 10, fontBoundingBoxAscent: 10}),
  } as unknown as CanvasRenderingContext2D);
  jest.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
  jest.spyOn(window, "Image").mockImplementation(() => {
    const image = document.createElement("img");
    image.decode = jest.fn().mockResolvedValue(undefined);
    return image;
  });
  const fakeSpines = [sorted[0], sorted[2]];
  const renderer = new BookshelfRenderer({books: fakeSpines, shelfHeightInches: 12});
  await renderer.render();
  expect(renderer.layout().map(spine => spine.height)).toEqual(fakeSpines.map(
    book => book.generatedSpineHeightInches! * 60,
  ));
});
