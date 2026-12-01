import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';
import { Profile } from '../pages/Profile';
import { logout, sendPostRequestToServer } from '../utils/utilities';

jest.mock('client-info', () => ({ getBrowser : () => ({ os : "test", name : "test" }) }), { virtual : true });
jest.mock('../utils/utilities', () => ({
  ...jest.requireActual('../utils/utilities'),
  logout : jest.fn(),
  sendPostRequestToServer : jest.fn()
}));
jest.mock('../ResponsiveHeader', () => ({
  ResponsiveHeader : ({ headerClick } : { headerClick : (link : string) => void }) =>
    <button onClick={() => headerClick("/login")}>open account login</button>
}));
jest.mock('../FooterCentered', () => ({ FooterCentered : () => null }));

afterEach(() => {
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  ["username", "authtoken", "hardcover_username"].forEach(name => {
    document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  });
});

it("returns to Profile after signing in with Hardcover from the account login", () => {
  (sendPostRequestToServer as jest.Mock).mockImplementation((endpoint, _data, callback) => {
    if(endpoint === "auth/hardcover/start"){
      callback(JSON.stringify({ statusCode : 200, body : { authorize_url : "#hardcover", state : "st" } }));
    } else if(endpoint === "auth/hardcover/callback"){
      callback(JSON.stringify({ statusCode : 200, body : { username : "reader", authtoken : "t", hardcover_username : "hc" } }));
    }
  });

  const { unmount } = render(<App/>);
  fireEvent.click(screen.getByRole("button", { name : "open account login" }));
  fireEvent.click(screen.getByRole("button", { name : "Sign in with Hardcover" }));
  unmount();

  window.history.replaceState({}, "", "/oauth/callback?code=c&state=st&iss=i");
  render(<App/>);
  expect(screen.getByText("reader's Profile")).toBeInTheDocument();
});

it("replaces the profile with a loading indicator as soon as logout starts", () => {
  document.cookie = "username=reader; path=/";
  render(<Profile widgetCallback={jest.fn()}/>);
  fireEvent.click(screen.getByRole("button", { name : "logout" }));
  expect(logout).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("status", { name : "Logging out" })).toBeInTheDocument();
  expect(screen.queryByText("reader's Profile")).not.toBeInTheDocument();
});
