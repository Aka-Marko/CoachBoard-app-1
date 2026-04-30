import React, { useState } from 'react';

export default function Controls({
  currentFrame,
  totalFrames,
  isPlaying,
  onSelectFrame,
  onAddFrame,
  onDeleteFrame,
  onPlay,
  onStop,
  onReset,
  onPreviousFrame,
  onNextFrame,
  sport,
  sports,
  onSportChange,
  sequences,
  currentSequenceId,
  onSequenceChange,
  onCreateSequence,
  onRenameSequence,
  onDeleteSequence,
  onLogout,
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameName, setRenameName] = useState('');

  const currentSequence = sequences[currentSequenceId];
  const sequenceArray = Object.entries(sequences).map(([id, seq]) => ({ id, ...seq }));

  const handleRenameStart = () => {
    setRenameName(currentSequence.name);
    setIsRenaming(true);
  };

  const handleRenameConfirm = () => {
    onRenameSequence(renameName);
    setIsRenaming(false);
  };

  const cancelRename = () => {
    setIsRenaming(false);
    setRenameName('');
  };

  return (
    <>
      {/* ── Fixed Top Bar ──────────────────────────────────────────────── */}
      <div className="top-bar">
        <span className="top-bar-title">🏟️ CoachBoard</span>
        <select
          value={sport}
          onChange={(e) => onSportChange(e.target.value)}
          disabled={isPlaying}
          className="top-bar-select"
        >
          {Object.entries(sports).map(([key, config]) => (
            <option key={key} value={key}>{config.label}</option>
          ))}
        </select>
        <button className="btn-top-logout" onClick={onLogout} title="Log out">⏻</button>
      </div>

      {/* ── Fixed Bottom Panel ─────────────────────────────────────────── */}
      <div className="bottom-panel">

        {/* Row 1: Sequence management */}
        <div className="bottom-row sequence-row">
          {isRenaming ? (
            <div className="rename-inline">
              <input
                type="text"
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameConfirm();
                  if (e.key === 'Escape') cancelRename();
                }}
                autoFocus
                className="rename-input-field"
                placeholder="Sequence name"
              />
              <button onClick={handleRenameConfirm} className="btn-icon btn-icon-confirm" title="Save">✓</button>
              <button onClick={cancelRename} className="btn-icon btn-icon-cancel" title="Cancel">✕</button>
            </div>
          ) : (
            <>
              <select
                value={currentSequenceId}
                onChange={(e) => onSequenceChange(e.target.value)}
                disabled={isPlaying}
                className="sequence-select"
              >
                {sequenceArray.map((seq) => (
                  <option key={seq.id} value={seq.id}>{seq.name}</option>
                ))}
              </select>
              <button onClick={onCreateSequence} disabled={isPlaying} className="btn-icon btn-icon-new" title="New sequence">＋</button>
              <button onClick={handleRenameStart} disabled={isPlaying} className="btn-icon btn-icon-rename" title="Rename">✎</button>
              <button
                onClick={onDeleteSequence}
                disabled={isPlaying || sequenceArray.length <= 1}
                className="btn-icon btn-icon-del"
                title="Delete sequence"
              >🗑</button>
            </>
          )}
        </div>

        {/* Row 2: Frame navigation */}
        <div className="bottom-row frame-row">
          <button
            onClick={onPreviousFrame}
            disabled={isPlaying || currentFrame === 0}
            className="btn-icon btn-icon-nav"
            title="Previous frame"
          >◀</button>

          <div className="frame-pills-scroll">
            {Array.from({ length: totalFrames }, (_, i) => (
              <button
                key={i}
                className={`frame-pill ${i === currentFrame ? 'active' : ''}`}
                onClick={() => onSelectFrame(i)}
                disabled={isPlaying}
                title={`Frame ${i + 1}`}
              />
            ))}
          </div>

          <button
            onClick={onNextFrame}
            disabled={isPlaying || currentFrame === totalFrames - 1}
            className="btn-icon btn-icon-nav"
            title="Next frame"
          >▶</button>

          <span className="frame-counter">{currentFrame + 1}/{totalFrames}</span>

          <button onClick={onAddFrame} disabled={isPlaying} className="btn-icon btn-icon-add-frame" title="Add frame">＋ Frame</button>
          <button
            onClick={onDeleteFrame}
            disabled={isPlaying || totalFrames <= 1}
            className="btn-icon btn-icon-del-frame"
            title="Delete frame"
          >🗑</button>
        </div>

        {/* Row 3: Playback */}
        <div className="bottom-row playback-row">
          {isPlaying ? (
            <button onClick={onStop} className="btn-action btn-stop">⏹ Stop</button>
          ) : (
            <button onClick={onPlay} disabled={totalFrames < 2} className="btn-action btn-play">▶ Play</button>
          )}
          <button onClick={onReset} disabled={isPlaying} className="btn-action btn-reset">↺ Reset</button>
          {isPlaying && <span className="playing-badge">Playing…</span>}
        </div>

      </div>
    </>
  );
}
