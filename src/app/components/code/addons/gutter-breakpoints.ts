import { EditorView, gutter, ViewUpdate } from "@codemirror/view";
import { Extension } from "@codemirror/state";
import { BreakMarker } from "./gutter-breakpoints-custom-marker";

export function BuildBreakPointGutterExtension(
  breakPointRef: { [key: number]: boolean },
  onChange: () => void
): Extension {
  const breakpoints = breakPointRef;
  return gutter({
    class: "asm-breakpoints",
    renderEmptyElements: true,

    domEventHandlers: {
      click: (view: EditorView, line: any, event: Event): boolean => {
        const lineNumber = view.state.doc.lineAt(line.from).number;

        breakpoints[lineNumber] = !breakpoints[lineNumber];
        // An empty transaction, so that the gutter is drawn again
        view.dispatch({});
        onChange();

        return true;
      },
    },
    lineMarkerChange: (update: ViewUpdate): boolean => {
      // const num = view.state.doc.lineAt(line.from).number;
      // breakpoints[num] = !breakpoints[num];
      return true;
    },
    lineMarker(view, line) {
      const num = view.state.doc.lineAt(line.from).number;
      return new BreakMarker(breakpoints[num]);
    },
  });
}
