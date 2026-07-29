import React, { useState, useRef } from 'react';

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
  logos,
  playerLogos,
  onLogoUpload,
  onDeleteLogo,
  onAssignLogo,
  onAssignLogoToAll,
  opponentLogos,
  onAssignOpponentLogo,
  onAssignOpponentLogoToAll,
  playerCount,
  homeCount,
  opponentCount,
  onHomeCountChange,
  onOpponentCountChange,
  isSaving,
}) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameName, setRenameName] = useState('');
  const [isLogosPanelOpen, setIsLogosPanelOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [pickerFor, setPickerFor] = useState(null); // null | 'all' | playerIndex

  const currentSequence = sequences[currentSequenceId];
  const sequenceArray = Object.entries(sequences).map(([id, seq]) => ({ id, ...seq }));
  // Built-in logos — always available, never deletable
  const builtInLogos = [
    { id: 'iksatra', name: 'IK Sätra', dataUrl: '/logos/iksatra.jpeg' },
    { id: 'ggik',    name: 'GGIK',      dataUrl: '/logos/ggik-eps-logga.png' },
  ];
  const builtInIds = new Set(builtInLogos.map((l) => l.id));
  const builtInPaths = new Set(builtInLogos.map((l) => l.dataUrl));
  const logosList = [
    ...builtInLogos,
    ...logos.filter((l) => !builtInIds.has(l.id) && !builtInPaths.has(l.dataUrl)),
  ];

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
        <span className="top-bar-title">
          🏟️ CoachBoard
          {isSaving && <span style={{ fontSize: '0.5em', color: '#ccc', marginLeft: '12px', fontWeight: 'normal', fontStyle: 'italic' }}>Saving...</span>}
        </span>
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
        <button
          className={`btn-top-logos${isLogosPanelOpen ? ' active' : ''}`}
          onClick={() => setIsLogosPanelOpen(prev => !prev)}
          title="Manage team logos"
        >🖼</button>
        <button className="btn-top-logout" onClick={onLogout} title="Log out">⏻</button>
      </div>
      {/* ── Logos Panel Overlay ──────────────────────────────────────── */}
      {isLogosPanelOpen && (
        <div className="logos-overlay" onClick={() => setIsLogosPanelOpen(false)}>
          <div className="logos-panel" onClick={e => e.stopPropagation()}>

            <div className="logos-panel-header">
              <span>Team Logos</span>
              <button className="btn-icon" onClick={() => setIsLogosPanelOpen(false)}>✕</button>
            </div>

            {/* Upload */}
            <div className="logos-panel-section">
              <div className="logos-panel-section-title">Upload</div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) onLogoUpload(file);
                  e.target.value = '';
                }}
              />
              <button className="btn-logo-upload" onClick={() => fileInputRef.current?.click()}>
                + Upload Logo
              </button>
            </div>

            {/* Gallery — IK Sätra always first, not deletable */}
            <div className="logos-panel-section">
              <div className="logos-panel-section-title">Logos</div>
              <div className="logos-gallery">
                {logosList.map(logo => (
                  <div key={logo.id} className="logo-gallery-item">
                    <img src={logo.dataUrl} alt={logo.name} className="logo-gallery-thumb" />
                    <span className="logo-gallery-name">{logo.name}</span>
                    {builtInIds.has(logo.id) ? (
                      <span className="btn-icon" style={{ fontSize: '0.75rem', color: '#90caf9', border: 'none', background: 'none' }}>★ default</span>
                    ) : (
                      <button
                        className="btn-icon btn-icon-del"
                        onClick={() => onDeleteLogo(logo.id)}
                        title="Delete logo"
                      >🗑</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Home + Opponent assignments — side by side */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>

              {/* Home team player assignments */}
              <div className="logos-panel-section" style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div className="logos-panel-section-title" style={{ marginBottom: 0 }}>Home Team</div>
                  <select
                    value={homeCount}
                    onChange={(e) => onHomeCountChange(Number(e.target.value))}
                    style={{ background: '#1a1a2e', color: '#90caf9', border: '1px solid #3a3a5a', borderRadius: '6px', padding: '3px 6px', fontSize: '0.85rem' }}
                    title="Players on field"
                  >
                    {Array.from({ length: playerCount }, (_, i) => (
                      <option key={i + 1} value={i + 1}>{i + 1}v…</option>
                    ))}
                  </select>
                </div>

                {/* Apply to all home */}
                <div className="logo-assignment-row logo-assignment-all">
                  <span className="logo-assignment-preview logo-assignment-preview-empty" style={{ fontSize: '0.65rem' }}>ALL</span>
                  <span className="logo-assignment-player">All</span>
                  <select
                    className="logo-assignment-select"
                    value=""
                    onChange={(e) => { if (e.target.value) onAssignLogoToAll(e.target.value, playerCount); e.target.value = ''; }}
                  >
                    <option value="">Apply to all…</option>
                    {logosList.map(logo => (
                      <option key={logo.id} value={logo.id}>{logo.name}</option>
                    ))}
                  </select>
                </div>

                {/* Per-player rows with preview */}
                {Array.from({ length: playerCount }, (_, i) => {
                  const assignedId = playerLogos[String(i)];
                  const assignedLogo = assignedId ? logosList.find(l => l.id === assignedId) : null;
                  return (
                    <div key={i} className="logo-assignment-row">
                      {assignedLogo ? (
                        <img src={assignedLogo.dataUrl} alt={assignedLogo.name} className="logo-assignment-preview" />
                      ) : (
                        <span className="logo-assignment-preview logo-assignment-preview-empty">{i + 1}</span>
                      )}
                      <span className="logo-assignment-player">P{i + 1}</span>
                      <select
                        className="logo-assignment-select"
                        value={assignedId || ''}
                        onChange={(e) => onAssignLogo(i, e.target.value || null)}
                      >
                        <option value="">Default</option>
                        {logosList.map(logo => (
                          <option key={logo.id} value={logo.id}>{logo.name}</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              {/* Opponent team player assignments */}
              <div className="logos-panel-section" style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div className="logos-panel-section-title" style={{ marginBottom: 0 }}>Opponents</div>
                  <select
                    value={opponentCount}
                    onChange={(e) => onOpponentCountChange(Number(e.target.value))}
                    style={{ background: '#1a1a2e', color: '#ef5350', border: '1px solid #3a3a5a', borderRadius: '6px', padding: '3px 6px', fontSize: '0.85rem' }}
                    title="Opponents on field"
                  >
                    {Array.from({ length: playerCount }, (_, i) => (
                      <option key={i + 1} value={i + 1}>…v{i + 1}</option>
                    ))}
                  </select>
                </div>

                {/* Apply to all opponents */}
                <div className="logo-assignment-row logo-assignment-all">
                  <span className="logo-assignment-preview logo-assignment-preview-empty" style={{ fontSize: '0.65rem' }}>ALL</span>
                  <span className="logo-assignment-player">All</span>
                  <select
                    className="logo-assignment-select"
                    value=""
                    onChange={(e) => { if (e.target.value) onAssignOpponentLogoToAll(e.target.value, playerCount); e.target.value = ''; }}
                  >
                    <option value="">Apply to all…</option>
                    {logosList.map(logo => (
                      <option key={logo.id} value={logo.id}>{logo.name}</option>
                    ))}
                  </select>
                </div>

                {/* Per-opponent rows */}
                {Array.from({ length: playerCount }, (_, i) => {
                  const assignedId = opponentLogos?.[String(i)];
                  const assignedLogo = assignedId ? logosList.find(l => l.id === assignedId) : null;
                  return (
                    <div key={i} className="logo-assignment-row">
                      {assignedLogo ? (
                        <img src={assignedLogo.dataUrl} alt={assignedLogo.name} className="logo-assignment-preview" />
                      ) : (
                        <span className="logo-assignment-preview logo-assignment-preview-empty">{i + 1}</span>
                      )}
                      <span className="logo-assignment-player">O{i + 1}</span>
                      <select
                        className="logo-assignment-select"
                        value={assignedId || ''}
                        onChange={(e) => onAssignOpponentLogo(i, e.target.value || null)}
                      >
                        <option value="">Default</option>
                        {logosList.map(logo => (
                          <option key={logo.id} value={logo.id}>{logo.name}</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

            </div>

          </div>
        </div>
      )}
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
