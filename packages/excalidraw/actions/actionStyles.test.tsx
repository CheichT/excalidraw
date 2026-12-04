import React from "react";

import { CODES } from "@excalidraw/common";

import { Excalidraw } from "../index";
import { API } from "../tests/helpers/api";
import { Keyboard } from "../tests/helpers/ui";
import { act, render } from "../tests/test-utils";

import { copiedStyles } from "./actionStyles";

const { h } = window;

const pressCopyStyles = () => {
  Keyboard.withModifierKeys({ ctrl: true, alt: true }, () => {
    Keyboard.codePress(CODES.C);
  });
};

describe("actionCopyStyles", () => {
  beforeEach(async () => {
    await render(<Excalidraw handleKeyboardGlobally />);
  });

  it("should copy styles and confirm when an element is selected", () => {
    const rectangle = API.createElement({
      type: "rectangle",
      strokeColor: "#e03131",
    });
    API.setElements([rectangle]);
    API.setSelectedElements([rectangle]);

    pressCopyStyles();

    expect(h.state.toast?.message).toBe("Copied styles.");
    expect(JSON.parse(copiedStyles)[0].strokeColor).toBe("#e03131");
  });

  it("should not confirm or overwrite copied styles when nothing is selected", () => {
    const rectangle = API.createElement({
      type: "rectangle",
      strokeColor: "#e03131",
    });
    API.setElements([rectangle]);
    API.setSelectedElements([rectangle]);
    pressCopyStyles();

    act(() => {
      API.setAppState({ toast: null });
    });
    API.clearSelection();

    pressCopyStyles();

    expect(h.state.toast).toBeNull();
    // the previously copied style is still the one available to paste
    expect(JSON.parse(copiedStyles)[0].strokeColor).toBe("#e03131");
  });
});
