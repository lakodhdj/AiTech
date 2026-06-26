import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-cpp';
import { PRISM_LANGUAGE_IDS } from '../constants/languages';
import './CodeEditor.css';

const EditorComponent = Editor?.default ?? Editor;

const GRAMMARS = {
  javascript: Prism.languages.javascript,
  python: Prism.languages.python,
  csharp: Prism.languages.csharp,
  cpp: Prism.languages.cpp,
};

export default function CodeEditor({ value, onChange, readOnly, language = 'javascript' }) {
  const prismId = PRISM_LANGUAGE_IDS[language] || 'javascript';
  const grammar = GRAMMARS[language] || GRAMMARS.javascript;

  return (
    <div className="codeEditor" data-language={language}>
      <EditorComponent
        value={value}
        onValueChange={onChange}
        highlight={(code) => Prism.highlight(code, grammar, prismId)}
        padding={12}
        textareaId="code-editor"
        className="codeEditorTextarea"
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
        readOnly={readOnly}
      />
    </div>
  );
}
