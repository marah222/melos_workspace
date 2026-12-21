import type { ReactNode } from 'react';
import { FileLanguage } from '../types/blueprint';

const DART_KEYWORDS = new Set([
  'abstract',
  'as',
  'async',
  'await',
  'case',
  'catch',
  'class',
  'const',
  'default',
  'else',
  'enum',
  'export',
  'extends',
  'factory',
  'false',
  'final',
  'for',
  'get',
  'if',
  'implements',
  'import',
  'in',
  'interface',
  'is',
  'late',
  'library',
  'null',
  'on',
  'operator',
  'override',
  'required',
  'return',
  'sealed',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'void',
  'while',
  'yield',
]);

function highlightDartLine(line: string): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//')) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  const tokens = line.split(/(\s+|'[^']*'|"[^"]*"|[{}()[\].,;:<>?=]+|@\w+)/g);
  return tokens.map((token, idx) => {
    if (!token) return null;
    if (token.startsWith("'") || token.startsWith('"')) {
      return (
        <span key={idx} className="text-emerald-700">
          {token}
        </span>
      );
    }
    if (token.startsWith('@')) {
      return (
        <span key={idx} className="text-amber-700">
          {token}
        </span>
      );
    }
    if (DART_KEYWORDS.has(token)) {
      return (
        <span key={idx} className="text-[#0175C2] font-medium">
          {token}
        </span>
      );
    }
    if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
      return (
        <span key={idx} className="text-indigo-700">
          {token}
        </span>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function highlightYamlLine(line: string): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) {
    return <span className="text-slate-500 italic">{line}</span>;
  }
  const match = /^(\s*[\w.-]+:)(\s*.*)$/.exec(line);
  if (match) {
    return (
      <>
        <span className="text-[#0175C2] font-medium">{match[1]}</span>
        <span className="text-slate-800">{match[2]}</span>
      </>
    );
  }
  return line;
}

export function renderHighlightedLine(line: string, language: FileLanguage): ReactNode {
  if (line.length === 0) return ' ';
  if (language === 'dart' || language === 'kotlin') {
    return highlightDartLine(line);
  }
  if (language === 'yaml') {
    return highlightYamlLine(line);
  }
  if (language === 'md' && line.startsWith('#')) {
    return <span className="text-[#02569B] font-semibold">{line}</span>;
  }
  if (language === 'json') {
    const match = /^(\s*"[^"]+":)(\s*.*)$/.exec(line);
    if (match) {
      return (
        <>
          <span className="text-[#0175C2] font-medium">{match[1]}</span>
          <span className="text-emerald-700">{match[2]}</span>
        </>
      );
    }
  }
  return line;
}
