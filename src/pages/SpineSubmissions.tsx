import React, { ReactElement, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ColorSchemeCtx } from '../ColorSchemeContext';
import { foundBook } from '../types/interfaces';
import { alphabetize_list_by_title } from '../utils/sorting';
import { sendGetRequestToServer } from '../utils/utilities';
import { Loading } from './Loading';
import { Upload } from './Upload';

interface SpineSubmissionsProps {
  username: string;
  editorOpen: boolean;
  onEditorChange: (view: ReactElement | null) => void;
}

const SUBMISSIONS_PER_PAGE = 50;
type SubmissionsStatus = "idle" | "loading" | "loaded" | "error";

export function SpineSubmissions({ username, editorOpen, onEditorChange }: SpineSubmissionsProps) {
  const { colorScheme } = useContext(ColorSchemeCtx);
  const [submissionsOpen, setSubmissionsOpen] = useState(false);
  const [submissions, setSubmissions] = useState<foundBook[] | null>(null);
  const [submissionsStatus, setSubmissionsStatus] = useState<SubmissionsStatus>("idle");
  const [submissionQuery, setSubmissionQuery] = useState("");
  const [submissionPage, setSubmissionPage] = useState(1);
  const submissionsInFlight = useRef(false);
  const submissionsId = useId();
  const returnToSubmission = useRef<{ scrollY: number; trigger?: HTMLButtonElement } | null>(null);

  const searchTerm = submissionQuery.trim().toLowerCase();
  const loading = submissionsStatus === "loading";
  const showSubmissions = !loading && submissions !== null;
  const matchingSubmissions = useMemo(() => submissions?.filter(book =>
    book.title.toLowerCase().includes(searchTerm) || (book.author ?? "").toLowerCase().includes(searchTerm)
  ) ?? [], [submissions, searchTerm]);
  const pageCount = Math.max(1, Math.ceil(matchingSubmissions.length / SUBMISSIONS_PER_PAGE));
  const currentPage = Math.min(submissionPage, pageCount);
  const pageStart = (currentPage - 1) * SUBMISSIONS_PER_PAGE;
  const pageEnd = Math.min(pageStart + SUBMISSIONS_PER_PAGE, matchingSubmissions.length);

  useEffect(() => {
    setSubmissionPage(page => Math.min(page, pageCount));
  }, [pageCount]);

  useLayoutEffect(() => {
    if (!editorOpen && !loading && returnToSubmission.current) {
      const { scrollY, trigger } = returnToSubmission.current;
      if (submissionsOpen) {
        trigger?.focus({ preventScroll: true });
        window.scrollTo(0, scrollY);
      }
      returnToSubmission.current = null;
    }
  }, [editorOpen, loading, submissionsOpen]);

  const loadSubmissions = async () => {
    if (submissionsInFlight.current) return;
    submissionsInFlight.current = true;
    setSubmissionsStatus("loading");

    let finished = false;
    const finish = (books?: foundBook[]) => {
      if (finished) return;
      finished = true;
      submissionsInFlight.current = false;
      if (books) setSubmissions(books);
      setSubmissionsStatus(books ? "loaded" : "error");
    };

    try {
      await sendGetRequestToServer("getbookspinesbysubmitter", "username=" + encodeURIComponent(username), (response: string) => {
        try {
          const parsed: { statusCode?: number; body?: unknown } | null = JSON.parse(response);
          if (parsed?.statusCode !== 200 || !Array.isArray(parsed.body) || !parsed.body.every(book =>
            typeof book?.title === "string" && typeof book.upload_id === "string" && book.upload_id !== ""
            && typeof book.fileName === "string" && book.fileName.trim() !== ""
            && (book.author == null || typeof book.author === "string")
          )) {
            finish();
            return;
          }
          finish(alphabetize_list_by_title(parsed.body));
        } catch {
          finish();
        }
      });
    } catch {
      finish();
    }
  };

  const openSubmission = (book: foundBook, trigger: HTMLButtonElement) => {
    const listScroll = window.scrollY;
    onEditorChange(
      <Upload
        foundBook={book}
        widgetCallback={onEditorChange}
        originCallback={(saved?: boolean) => {
          returnToSubmission.current = { scrollY: listScroll, trigger: saved ? undefined : trigger };
          onEditorChange(null);
          if (saved) void loadSubmissions();
        }}
      />
    );
  };

  const toggleSubmissions = () => {
    setSubmissionsOpen(!submissionsOpen);
    if (!submissionsOpen && submissionsStatus === "idle") void loadSubmissions();
  };

  return (
    <>
      <button type="button" className="bs_submissions_row bs_submissions_toggle" onClick={toggleSubmissions}
        aria-expanded={submissionsOpen} aria-controls={submissionsId}>
        <span>Your Spine Submissions</span>
        <span aria-hidden="true" className={`arrow ${submissionsOpen ? "arrow-down" : "arrow-right"} arrow_${colorScheme}`}></span>
      </button>
      <div id={submissionsId} className="bs_submissions_panel" hidden={!submissionsOpen}>
        {showSubmissions && (
          <input type="search" aria-label="Search spine submissions" placeholder="Search by title or author"
            className={`bs_text_input bs_text_input_${colorScheme} bs_submissions_search`} value={submissionQuery}
            onChange={event => {
              setSubmissionQuery(event.target.value);
              setSubmissionPage(1);
            }} />
        )}
        <div className={showSubmissions ? "bs_submissions_pagination" : undefined} hidden={!loading && !showSubmissions}>
          <div role="status" aria-label={loading ? "Loading spine submissions" : undefined}>
            {loading && <Loading/>}
            {showSubmissions && (
              submissions.length === 0 ? "You haven't submitted any book spine images."
                : matchingSubmissions.length === 0 ? "No spine submissions match your search."
                : `${pageStart + 1}–${pageEnd} of ${matchingSubmissions.length}`
            )}
          </div>
          {showSubmissions && pageCount > 1 && (
            <div className="bs_submissions_page_buttons">
              <button type="button" className="bs_button" disabled={currentPage === 1}
                onClick={() => setSubmissionPage(currentPage - 1)}>Previous</button>
              <button type="button" className="bs_button" disabled={currentPage === pageCount}
                onClick={() => setSubmissionPage(currentPage + 1)}>Next</button>
            </div>
          )}
        </div>
        {submissionsStatus === "error" && (
          <div className="profile_err_text_container">
            <p role="alert" className="profile_err_text">
              Something went wrong loading your spine submissions.
              {submissions !== null && " Retry to edit your submissions."}
            </p>
            <button type="button" className="bs_button bs_submissions_retry" onClick={loadSubmissions}>Retry</button>
          </div>
        )}
        {showSubmissions && (
          <ul className="bs_submissions_list" aria-label="Spine submissions">
            {matchingSubmissions.slice(pageStart, pageEnd).map(book => (
              <li key={book.upload_id} className="bs_submissions_item">
                <button type="button" className={`bs_submissions_action a_${colorScheme}`}
                  aria-label={book.title} title={book.title} disabled={submissionsStatus !== "loaded"}
                  onClick={event => openSubmission(book, event.currentTarget)}>
                  {book.title.length > 30 ? book.title.substring(0, 27) + "..." : book.title}
                </button>
                <div className="bs_box_line"></div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
