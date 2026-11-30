import clsx from "clsx";

import { useTunnels } from "../../context/tunnels";
import { useEditorPermissions, useExecuteCommand } from "../../headless";
import { ExitZenModeButton, UndoRedoActions, ZoomActions } from "../Actions";
import { HelpButton } from "../HelpButton";
import { Minimap } from "../Minimap/Minimap";
import { Section } from "../Section";
import Stack from "../../ui/Stack";

import type { UIAppState } from "../../types";

const Footer = ({
  appState,
  showExitZenModeBtn,
  renderWelcomeScreen,
  defaultUIEnabled,
  zoomUIEnabled,
  minimapUIEnabled,
}: {
  appState: UIAppState;
  showExitZenModeBtn: boolean;
  renderWelcomeScreen: boolean;
  defaultUIEnabled: boolean;
  zoomUIEnabled: boolean;
  /** whether the minimap (when toggled on) and its toggle are rendered */
  minimapUIEnabled: boolean;
}) => {
  const { FooterCenterTunnel, WelcomeScreenHelpHintTunnel } = useTunnels();
  const { navigationEnabled } = useEditorPermissions();
  const toggleShortcuts = useExecuteCommand("toggleShortcuts");

  return (
    <footer
      role="contentinfo"
      className="layer-ui__wrapper__footer App-menu App-menu_bottom"
    >
      {/* footer-left is not faded out in zen mode: it holds the zoom controls,
          which stay visible (chrome-less). Its children opt in individually. */}
      {(defaultUIEnabled || (zoomUIEnabled && navigationEnabled)) && (
        <div className="layer-ui__wrapper__footer-left zen-mode-transition">
          {minimapUIEnabled && appState.minimapEnabled && (
            <Minimap
              className={clsx("zen-mode-transition", {
                "layer-ui__wrapper__footer-left--transition-bottom":
                  appState.zenModeEnabled,
              })}
            />
          )}
          <Stack.Col gap={2}>
            <Section heading="canvasActions">
              {(zoomUIEnabled || minimapUIEnabled) && navigationEnabled && (
                <ZoomActions
                  zoomUIEnabled={zoomUIEnabled}
                  minimapUIEnabled={minimapUIEnabled}
                  zenModeEnabled={appState.zenModeEnabled}
                />
              )}

              {defaultUIEnabled && !appState.viewModeEnabled && (
                <UndoRedoActions
                  className={clsx("zen-mode-transition", {
                    "layer-ui__wrapper__footer-left--transition-bottom":
                      appState.zenModeEnabled,
                  })}
                />
              )}
            </Section>
          </Stack.Col>
        </div>
      )}
      <FooterCenterTunnel.Out />
      {(defaultUIEnabled || renderWelcomeScreen) && (
        <div
          className={clsx(
            "layer-ui__wrapper__footer-right zen-mode-transition",
            {
              "transition-right": appState.zenModeEnabled,
            },
          )}
        >
          <div style={{ position: "relative" }}>
            {renderWelcomeScreen && <WelcomeScreenHelpHintTunnel.Out />}
            {defaultUIEnabled && (
              <HelpButton onClick={() => toggleShortcuts(undefined, "api")} />
            )}
          </div>
        </div>
      )}
      {defaultUIEnabled && (
        <ExitZenModeButton showExitZenModeBtn={showExitZenModeBtn} />
      )}
    </footer>
  );
};

export default Footer;
Footer.displayName = "Footer";
