import { useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import socketService from "../../services/socket";
import { messageAPI } from "../../services/api";

const MessageInput = ({ onSend, onDateJump, conversationId, minDate, maxDate }) => {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [showDateInput, setShowDateInput] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);
  const fromDateRef = useRef(null);

  const handleChange = (e) => {
    setMessage(e.target.value);

    // Handle typing indicator
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socketService.startTyping(conversationId, user._id, user.username);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socketService.stopTyping(conversationId, user._id);
    }, 1000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      onSend(message.trim());
      setMessage("");

      // Stop typing indicator
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTypingRef.current) {
        isTypingRef.current = false;
        socketService.stopTyping(conversationId, user._id);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleCalendarClick = () => {
    if (showDateInput) {
      setShowDateInput(false);
      setFromDate("");
      setToDate("");
    } else {
      setShowDateInput(true);
      setTimeout(() => fromDateRef.current?.showPicker(), 0);
    }
  };

  const handleFromChange = (e) => {
    setFromDate(e.target.value);
    if (e.target.value && toDate) {
      onDateJump(e.target.value, toDate);
    }
  };

  const handleToChange = (e) => {
    setToDate(e.target.value);
    if (fromDate && e.target.value) {
      onDateJump(fromDate, e.target.value);
    }
  };

  const handleDateGo = () => {
    if (fromDate && toDate) {
      onDateJump(fromDate, toDate);
      setShowDateInput(false);
      setFromDate("");
      setToDate("");
    }
  };

  const handleGenerateSummary = async () => {
    if (!fromDate || !toDate) return;
    setSummaryLoading(true);
    try {
      const { data } = await messageAPI.summarizeMessages(conversationId, {
        fromDate,
        toDate,
      });
      setSummaryText(data.summary);
      setShowSummary(true);
    } catch {
      setSummaryText("Failed to generate summary. Please try again.");
      setShowSummary(true);
    } finally {
      setSummaryLoading(false);
    }
  };

  const closeSummary = () => {
    setShowSummary(false);
    setSummaryText("");
  };

  return (
    <form className="message-input-container" onSubmit={handleSubmit}>
      {showDateInput && (
        <>
        <div
          className="date-input-overlay"
          onClick={() => { setShowDateInput(false); setFromDate(""); setToDate(""); }}
        />
        <div className="date-input-bar">
          <svg
            className="date-input-icon"
            viewBox="0 0 24 24"
            fill="none"
            width="18"
            height="18"
          >
            <rect
              x="3"
              y="4"
              width="18"
              height="18"
              rx="2"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M16 2v4M8 2v4M3 10h18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <div className="date-range-inputs">
            <label className="date-range-label">
              <span>From</span>
              <input
                ref={fromDateRef}
                type="date"
                className="date-jump-input"
                value={fromDate}
                min={minDate || undefined}
                max={toDate || maxDate || undefined}
                onChange={handleFromChange}
              />
            </label>
            <span className="date-range-divider">—</span>
            <label className="date-range-label">
              <span>To</span>
              <input
                type="date"
                className="date-jump-input"
                value={toDate}
                min={fromDate || minDate || undefined}
                max={maxDate || undefined}
                onChange={handleToChange}
              />
            </label>
          </div>
          <button
            type="button"
            className="date-go-button"
            disabled={!fromDate || !toDate}
            onClick={handleDateGo}
          >
            Go
          </button>
          <button
            type="button"
            className="date-go-button ai-summary-button"
            disabled={!fromDate || !toDate || summaryLoading}
            onClick={handleGenerateSummary}
          >
            {summaryLoading ? "Summarizing..." : "Generate AI Summary"}
          </button>
        </div>
        </>
      )}
      {showSummary && (
        <>
          <div className="summary-overlay" onClick={closeSummary} />
          <div className="summary-card">
            <div className="summary-header">
              <div>
                <h3>AI Summary</h3>
                <span className="summary-date-range">{fromDate} — {toDate}</span>
              </div>
              <button className="summary-close-button" onClick={closeSummary}>
                <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                  <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="summary-content">{summaryText}</div>
          </div>
        </>
      )}
      <div className="message-input-wrapper">
        <textarea
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="message-input"
          rows="1"
        />
        <button
          type="button"
          className={`calendar-button ${showDateInput ? "active" : ""}`}
          onClick={handleCalendarClick}
          title="Jump to date range"
        >
          <svg viewBox="0 0 24 24" fill="none">
            <rect
              x="3"
              y="4"
              width="18"
              height="18"
              rx="2"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M16 2v4M8 2v4M3 10h18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="12" cy="16" r="1.5" fill="currentColor" />
          </svg>
        </button>
        <button
          type="submit"
          className="send-button"
          disabled={!message.trim()}
        >
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </form>
  );
};

export default MessageInput;
