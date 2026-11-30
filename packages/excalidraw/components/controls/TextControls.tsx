import { useEffect, useMemo, useRef, useState } from "react";

import { FONT_SIZES, VERTICAL_ALIGN } from "@excalidraw/common";

import type {
  ElementsMap,
  TextAlign,
  VerticalAlign,
} from "@excalidraw/element/types";

import { t } from "../../i18n";
import {
  restoreCaretPosition,
  withCaretPositionPreservation,
} from "../../hooks/useTextEditorFocus";
import {
  useEditorDocument,
  useEditorElements,
  useEditorState,
  useProperty,
  useStylesPanelMode,
} from "../../headless";
import { FontPicker } from "../FontPicker/FontPicker";
import { RadioSelection } from "../../ui/RadioSelection";
import {
  FontSizeExtraLargeIcon,
  FontSizeLargeIcon,
  FontSizeMediumIcon,
  FontSizeSmallIcon,
  TextAlignBottomIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignMiddleIcon,
  TextAlignRightIcon,
  TextAlignTopIcon,
} from "../icons";

import type { FontFamilyData } from "../../headless";

type TextControlProps = {
  data?: {
    /** keeps the compact panel's popover open while applying a change */
    onPreventClose?: () => void;
  };
};

export const FontSizeControl = ({ data }: TextControlProps) => {
  const isCompact = useStylesPanelMode() !== "full";
  const isEditingText = useEditorState((state) => !!state.editingTextElement);
  const property = useProperty("fontSize");

  return (
    <fieldset>
      <legend>{t("labels.fontSize")}</legend>
      <div className="buttonList">
        <RadioSelection
          group="font-size"
          options={[
            {
              value: FONT_SIZES.sm,
              text: t("labels.small"),
              icon: FontSizeSmallIcon,
              testId: "fontSize-small",
            },
            {
              value: FONT_SIZES.md,
              text: t("labels.medium"),
              icon: FontSizeMediumIcon,
              testId: "fontSize-medium",
            },
            {
              value: FONT_SIZES.lg,
              text: t("labels.large"),
              icon: FontSizeLargeIcon,
              testId: "fontSize-large",
            },
            {
              value: FONT_SIZES.xl,
              text: t("labels.veryLarge"),
              icon: FontSizeExtraLargeIcon,
              testId: "fontSize-veryLarge",
            },
          ]}
          value={property.value}
          onChange={(value) => {
            withCaretPositionPreservation(
              () => property.set(value),
              isCompact,
              isEditingText,
              data?.onPreventClose,
            );
          }}
        />
      </div>
    </fieldset>
  );
};

export const FontFamilyControl = () => {
  const appState = useEditorState();
  const elements = useEditorElements();
  const stylesPanelMode = useStylesPanelMode();
  const isCompact = stylesPanelMode !== "full";
  const editorDocument = useEditorDocument();
  const property = useProperty("fontFamily");

  const cachedElementsRef = useRef<ElementsMap>(new Map());
  const prevSelectedFontFamilyRef = useRef<number | null>(null);
  // relying on state batching as multiple `FontPicker` handlers could be called in rapid succession and we want to combine them
  const [batchedData, setBatchedData] = useState<FontFamilyData>({});
  const isUnmounted = useRef(true);

  const selectedFontFamily = useMemo(() => {
    // popup opened, use cached elements
    if (
      batchedData.openPopup === "fontFamily" &&
      appState.openPopup === "fontFamily"
    ) {
      return property.meta.getValueFromSnapshot(cachedElementsRef.current);
    }

    // popup closed, use all elements
    if (!batchedData.openPopup && appState.openPopup !== "fontFamily") {
      return property.value;
    }

    // popup props are not in sync, hence we are in the middle of an update, so keeping the previous value we've had
    return prevSelectedFontFamilyRef.current;
    // recomputed on state & scene changes only (`property` is per-render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchedData.openPopup, appState, elements]);

  useEffect(() => {
    prevSelectedFontFamilyRef.current = selectedFontFamily;
  }, [selectedFontFamily]);

  useEffect(() => {
    if (Object.keys(batchedData).length) {
      property.update(batchedData);
      // reset the data after we've used the data
      setBatchedData({});
    }
    // call update only on internal state changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchedData]);

  useEffect(() => {
    isUnmounted.current = false;

    return () => {
      isUnmounted.current = true;
    };
  }, []);

  return (
    <>
      {stylesPanelMode === "full" && <legend>{t("labels.fontFamily")}</legend>}
      <FontPicker
        isOpened={appState.openPopup === "fontFamily"}
        selectedFontFamily={selectedFontFamily}
        hoveredFontFamily={appState.currentHoveredFontFamily}
        topPicks={appState.fontTopPicks}
        compactMode={stylesPanelMode !== "full"}
        onTopPicksChange={(fontTopPicks) => property.update({ fontTopPicks })}
        onSelect={(fontFamily) => {
          withCaretPositionPreservation(
            () => {
              setBatchedData({
                openPopup: null,
                currentHoveredFontFamily: null,
                currentItemFontFamily: fontFamily,
              });
              // defensive clear so immediate close won't abuse the cached elements
              cachedElementsRef.current.clear();
            },
            isCompact,
            !!appState.editingTextElement,
          );
        }}
        onHover={(fontFamily) => {
          setBatchedData({
            currentHoveredFontFamily: fontFamily,
            cachedElements: new Map(cachedElementsRef.current),
            resetContainers: true,
          });
        }}
        onLeave={() => {
          setBatchedData({
            currentHoveredFontFamily: null,
            cachedElements: new Map(cachedElementsRef.current),
            resetAll: true,
          });
        }}
        onPopupChange={(open) => {
          if (open) {
            // open, populate the cache from scratch
            cachedElementsRef.current = property.meta.snapshotTargetElements();

            setBatchedData({
              ...batchedData,
              openPopup: "fontFamily",
            });
          } else {
            const fontFamilyData = {
              currentHoveredFontFamily: null,
              cachedElements: new Map(cachedElementsRef.current),
              resetAll: true,
            } as FontFamilyData;

            setBatchedData({
              ...fontFamilyData,
            });
            cachedElementsRef.current.clear();

            // Refocus text editor when font picker closes if we were editing text
            if (isCompact && appState.editingTextElement) {
              restoreCaretPosition(null, editorDocument.ownerDocument); // Just refocus without saved position
            }
          }
        }}
      />
    </>
  );
};

export const TextAlignControl = ({ data }: TextControlProps) => {
  const isCompact = useStylesPanelMode() !== "full";
  const isEditingText = useEditorState((state) => !!state.editingTextElement);
  const property = useProperty("textAlign");

  return (
    <fieldset>
      <legend>{t("labels.textAlign")}</legend>
      <div className="buttonList">
        <RadioSelection<TextAlign | false>
          group="text-align"
          options={[
            {
              value: "left",
              text: t("labels.left"),
              icon: TextAlignLeftIcon,
              testId: "align-left",
            },
            {
              value: "center",
              text: t("labels.center"),
              icon: TextAlignCenterIcon,
              testId: "align-horizontal-center",
            },
            {
              value: "right",
              text: t("labels.right"),
              icon: TextAlignRightIcon,
              testId: "align-right",
            },
          ]}
          value={property.value}
          onChange={(value) => {
            withCaretPositionPreservation(
              () => property.set(value as TextAlign),
              isCompact,
              isEditingText,
              data?.onPreventClose,
            );
          }}
        />
      </div>
    </fieldset>
  );
};

export const VerticalAlignControl = ({ data }: TextControlProps) => {
  const isCompact = useStylesPanelMode() !== "full";
  const isEditingText = useEditorState((state) => !!state.editingTextElement);
  const theme = useEditorState((state) => state.theme);
  const property = useProperty("verticalAlign");

  return (
    <fieldset>
      <div className="buttonList">
        <RadioSelection<VerticalAlign | false>
          group="text-align"
          options={[
            {
              value: VERTICAL_ALIGN.TOP,
              text: t("labels.alignTop"),
              icon: <TextAlignTopIcon theme={theme} />,
              testId: "align-top",
            },
            {
              value: VERTICAL_ALIGN.MIDDLE,
              text: t("labels.centerVertically"),
              icon: <TextAlignMiddleIcon theme={theme} />,
              testId: "align-middle",
            },
            {
              value: VERTICAL_ALIGN.BOTTOM,
              text: t("labels.alignBottom"),
              icon: <TextAlignBottomIcon theme={theme} />,
              testId: "align-bottom",
            },
          ]}
          value={property.value}
          onChange={(value) => {
            withCaretPositionPreservation(
              () => property.set(value as VerticalAlign),
              isCompact,
              isEditingText,
              data?.onPreventClose,
            );
          }}
        />
      </div>
    </fieldset>
  );
};
