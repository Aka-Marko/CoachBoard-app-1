import React, { useState } from 'react';

/**
 * Controls component — frame navigation, playback, sport selection, and sequence management.
 *
 * Props:
 *  - currentFrame    : index of the active frame
 *  - totalFrames     : total number of saved frames
 *  - isPlaying       : whether animation is in progress
 *  - onSelectFrame   : (index) => void
 *  - onAddFrame      : () => void
 *  - onDeleteFrame   : () => void
 *  - onPlay          : () => void
 *  - onStop          : () => void
 *  - onReset         : () => void
 *  - onPreviousFrame : () => void
 *  - onNextFrame     : () => void
 *  - sport           : current sport type
 *  - sports          : all sport configurations
 *  - onSportChange   : (sport) => void
 *  - sequences       : all sequences { id: { name, frames, created } }
 *  - currentSequenceId : id of current sequence
 *  - onSequenceChange : (sequenceId) => void
 *  - onCreateSequence : () => void
 *  - onRenameSequence : (newName) => void
 *  - onDeleteSequence : () => void
 */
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
  
  const handleRename = () => {
    if (!isRenaming) {
      setRenameName(currentSequence.name);
      setIsRenaming(true);
    } else {
      onRenameSequence(renameName);
      setIsRenaming(false);
    }
  };
  
  const cancelRename = () => {
    setIsRenaming(false);
    setRenameName('');
  };
  return (
    <div className="controls">
      {/* ── Sport & Sequence Selection ──────────────────────────── */}
      <div className="selection-bar">
        <div className="sport-selector">
          <label>Sport:</label>
          <select value={sport} onChange={(e) => onSportChange(e.target.value)} disabled={isPlaying}>
            {Object.entries(sports).map(([key, config]) => (
              <option key={key} value={key}>
                {config.name}
              </option>
            ))}
          </select>
        </div>
        
        <div className="sequence-selector">
          <label>Sequence:</label>
          <select 
            value={currentSequenceId} 
            onChange={(e) => onSequenceChange(e.target.value)} 
            disabled={isPlaying}
          >
            {sequenceArray.map((seq) => (
              <option key={seq.id} value={seq.id}>
                {seq.name}
              </option>
            ))}
          </select>
          
          <div className="sequence-actions">
            <button 
              onClick={onCreateSequence} 
              disabled={isPlaying} 
              className="btn btn-new-sequence"
              title="Create new sequence"
            >
              ＋
            </button>
            
            {isRenaming ? (
              <div className="rename-input">
                <input
                  type="text"
                  value={renameName}
                  onChange={(e) => setRenameName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRename();
                    if (e.key === 'Escape') cancelRename();
                  }}
                  autoFocus
                  placeholder="Sequence name"
                />
                <button onClick={handleRename} className="btn btn-save" title="Save">
                  ✓
                </button>
                <button onClick={cancelRename} className="btn btn-cancel" title="Cancel">
                  ✕
                </button>
              </div>
            ) : (
              <button 
                onClick={handleRename} 
                disabled={isPlaying} 
                className="btn btn-rename"
                title="Rename sequence"
              >
                ✎
              </button>
            )}
            
            <button 
              onClick={onDeleteSequence} 
              disabled={isPlaying || sequenceArray.length <= 1} 
              className="btn btn-delete-sequence"
              title="Delete sequence"
            >
              🗑
            </button>
          </div>
        </div>
      </div>
      {/* ── Frame selector ───────────────────────────────────────── */}
      <div className="frame-navigation">
        <button
          onClick={onPreviousFrame}
          disabled={isPlaying || currentFrame === 0}
          className="btn btn-nav"
          title="Previous Frame"
        >
          ◀ Prev
        </button>
        
        <div className="frame-selector">
          {Array.from({ length: totalFrames }, (_, i) => (
            <button
              key={i}
              className={`frame-btn ${i === currentFrame ? 'active' : ''}`}
              onClick={() => onSelectFrame(i)}
              disabled={isPlaying}
              title={`Frame ${i + 1}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        
        <button
          onClick={onNextFrame}
          disabled={isPlaying || currentFrame === totalFrames - 1}
          className="btn btn-nav"
          title="Next Frame"
        >
          Next ▶
        </button>
      </div>

      {/* ── Action buttons ───────────────────────────────────────── */}
      <div className="action-buttons">
        <button onClick={onAddFrame} disabled={isPlaying} className="btn btn-add">
          ＋ Add Frame
        </button>

        <button
          onClick={onDeleteFrame}
          disabled={isPlaying || totalFrames <= 1}
          className="btn btn-delete"
        >
          🗑 Delete Frame
        </button>

        {isPlaying ? (
          <button onClick={onStop} className="btn btn-stop">
            ⏹ Stop
          </button>
        ) : (
          <button
            onClick={onPlay}
            disabled={totalFrames < 2}
            className="btn btn-play"
          >
            ▶ Play
          </button>
        )}

        <button onClick={onReset} disabled={isPlaying} className="btn btn-reset">
          ↺ Reset
        </button>

        <button onClick={onLogout} className="btn btn-logout">
          ⏻ Log Out
        </button>
      </div>

      {/* ── Status bar ───────────────────────────────────────────── */}
      <p className="status">
        <span>Sequence: <strong>{currentSequence?.name}</strong></span>
        <span>Frame <strong>{currentFrame + 1}</strong> / {totalFrames}</span>
        {isPlaying && <span className="playing-badge">  Playing…</span>}
      </p>
    </div>
  );
}
