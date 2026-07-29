import React from 'react';
import Field from './Field';
import Controls from './Controls';
import SPORTS from './sports';
import Login from './Login';
import useAuth from './hooks/useAuth';
import useLogos from './hooks/useLogos';
import useBoard from './hooks/useBoard';
import { PLAYER_COUNT, FIELD_WIDTH, FIELD_HEIGHT } from './constants';

export default function App() {
  const { user, logout } = useAuth();
  const {
    logos,
    playerLogos,
    opponentLogos,
    handleLogoUpload,
    handleDeleteLogo,
    handleAssignLogo,
    handleAssignLogoToAll,
    handleAssignOpponentLogo,
    handleAssignOpponentLogoToAll,
  } = useLogos(user);
  const board = useBoard(user);

  if (!user) return <Login />;

  // Use sport-specific player count (ice hockey has 6, others have 5)
  const effectivePlayerCount = board.sportConfig?.playerCount || PLAYER_COUNT;

  // Build per-player logo URLs to pass down to Field → Player
  const playerLogoSrcs = Array.from({ length: effectivePlayerCount }, (_, i) => {
    const logoId = playerLogos[String(i)];
    if (!logoId) return null;
    if (logoId === 'iksatra') return '/logos/iksatra.jpeg';
    return logos.find((l) => l.id === logoId)?.dataUrl ?? null;
  });

  // Build per-opponent logo URLs
  const opponentLogoSrcs = Array.from({ length: effectivePlayerCount }, (_, i) => {
    const logoId = opponentLogos[String(i)];
    if (!logoId) return null;
    if (logoId === 'iksatra') return '/logos/iksatra.jpeg';
    return logos.find((l) => l.id === logoId)?.dataUrl ?? null;
  });

  return (
    <div className="app">
      <Controls
        currentFrame={board.currentFrame}
        totalFrames={board.frames.length}
        isPlaying={board.isPlaying}
        onSelectFrame={board.setCurrentFrame}
        onAddFrame={board.addFrame}
        onDeleteFrame={board.deleteFrame}
        onPlay={board.playAnimation}
        onStop={board.stopAnimation}
        onReset={board.resetAll}
        onPreviousFrame={board.goToPreviousFrame}
        onNextFrame={board.goToNextFrame}
        sport={board.sport}
        sports={SPORTS}
        onSportChange={board.changeSport}
        sequences={board.sequences}
        currentSequenceId={board.currentSequenceId}
        onSequenceChange={board.setCurrentSequenceId}
        onCreateSequence={board.createNewSequence}
        onRenameSequence={board.renameSequence}
        onDeleteSequence={board.deleteSequence}
        onLogout={logout}
        logos={logos}
        playerLogos={playerLogos}
        onLogoUpload={handleLogoUpload}
        onDeleteLogo={handleDeleteLogo}
        onAssignLogo={handleAssignLogo}
        onAssignLogoToAll={handleAssignLogoToAll}
        onAssignOpponentLogo={handleAssignOpponentLogo}
        onAssignOpponentLogoToAll={handleAssignOpponentLogoToAll}
        opponentLogos={opponentLogos}
        playerCount={effectivePlayerCount}
        homeCount={board.homeCount}
        opponentCount={board.opponentCount}
        onHomeCountChange={board.setHomeCount}
        onOpponentCountChange={board.setOpponentCount}
        isSaving={board.isSaving}
      />
      <div className="field-wrapper">
        <Field
          width={FIELD_WIDTH}
          height={FIELD_HEIGHT}
          positions={board.positions}
          ballPos={board.ballPos}
          onPlayerMove={board.handlePlayerMove}
          onBallMove={board.handleBallMove}
          onBallDrop={board.handleBallDrop}
          opponentPositions={board.opponentPositions}
          onOpponentMove={board.handleOpponentMove}
          opponentLogoSrcs={opponentLogoSrcs}
          homeCount={board.homeCount}
          opponentCount={board.opponentCount}
          animPaths={board.animPaths}
          sportConfig={board.sportConfig}
          disabled={board.isPlaying}
          playerLogoSrcs={playerLogoSrcs}
        />
      </div>
    </div>
  );
}






