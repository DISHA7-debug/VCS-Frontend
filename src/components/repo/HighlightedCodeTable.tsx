import React from "react";
import { Highlight, Prism, themes, type Language } from "prism-react-renderer";

const NEEDED_GRAMMARS = new Set<string>([
  "clike",
  "javascript",
  "typescript",
  "jsx",
  "tsx",
  "json",
  "css",
  "markdown",
  "yaml",
  "bash",
  "python",
  "go",
  "rust",
  "markup",
]);

let grammarsPruned = false;
function ensureNeededGrammarsOnly(): void {
  if (grammarsPruned) return;
  grammarsPruned = true;
  for (const key of Object.keys(Prism.languages)) {
    if (!NEEDED_GRAMMARS.has(key)) {
      delete Prism.languages[key];
    }
  }
}

export interface HighlightedCodeTableProps {
  code: string;
  language: Language;
  theme: "dark" | "light";
}

export const HighlightedCodeTable: React.FC<HighlightedCodeTableProps> = ({
  code,
  language,
  theme,
}) => {
  ensureNeededGrammarsOnly();
  const effectiveLang: Language = Prism.languages[language] ? language : "clike";

  return (
    <Highlight
      prism={Prism}
      theme={theme === "dark" ? themes.vsDark : themes.github}
      code={code}
      language={effectiveLang}
    >
      {({ tokens, getLineProps, getTokenProps }) => (
        <table className="rs-code-table">
          <tbody>
            {tokens.map((lineTokens, lineIdx) => {
              const lineProps = getLineProps({ line: lineTokens });
              return (
                <tr
                  key={lineIdx}
                  className={lineProps.className}
                  style={{ background: "transparent" }}
                >
                  <td className="rs-code-ln" aria-hidden="true">
                    {lineIdx + 1}
                  </td>
                  <td className="rs-code-cell">
                    <code className="rs-code-line">
                      {lineTokens.length === 1 && lineTokens[0]?.empty
                        ? "\u200B"
                        : lineTokens.map((token, tokenIdx) => {
                            const tokenProps = getTokenProps({ token });
                            return (
                              <span
                                key={tokenIdx}
                                className={tokenProps.className}
                                style={tokenProps.style}
                              >
                                {tokenProps.children}
                              </span>
                            );
                          })}
                    </code>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Highlight>
  );
};

export default HighlightedCodeTable;
