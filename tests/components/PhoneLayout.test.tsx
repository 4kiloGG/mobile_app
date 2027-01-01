import fs from 'fs';
import path from 'path';

import { NavigationContext } from '@react-navigation/native';
import { act, render } from '@testing-library/react-native';
import React from 'react';
import { StatusBar } from 'react-native';
import ts from 'typescript';

import { LightStatusBar } from '@/components/primitives/LightStatusBar';

const ROOT = path.join(__dirname, '..', '..');

function screens(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return screens(full);
    return entry.name.endsWith('.tsx') ? [full] : [];
  });
}

// NativeWind drops `style={({ pressed }) => ...}` on a phone, so the button loses its whole layout.
// Jest skips NativeWind, so only reading the code can catch it.
it('every Pressable with a style function opts out of NativeWind', () => {
  const broken: string[] = [];
  for (const file of ['app', 'components'].flatMap(dir => screens(path.join(ROOT, dir)))) {
    const source = ts.createSourceFile(
      file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX,
    );
    const visit = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attribute = (name: string) => node.attributes.properties.find(
          (p): p is ts.JsxAttribute => ts.isJsxAttribute(p) && p.name.getText() === name,
        );
        const style = attribute('style')?.initializer;
        const styleIsFunction = style && ts.isJsxExpression(style) && style.expression && ts.isArrowFunction(style.expression);
        if (styleIsFunction && !attribute('cssInterop')) {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart());
          broken.push(`${path.relative(ROOT, file)}:${line + 1}`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(broken).toEqual([]);
});

// On a phone `space-x-*` and `space-y-*` compile to nothing. `gap-x-*` and `gap-y-*` work.
it('no screen relies on the space-* classes', () => {
  const broken = ['app', 'components']
    .flatMap(dir => screens(path.join(ROOT, dir)))
    .filter(file => /\bspace-[xy]-[\d.]+/.test(fs.readFileSync(file, 'utf8')))
    .map(file => path.relative(ROOT, file));
  expect(broken).toEqual([]);
});

it('uses white status bar icons only while its screen is in front', () => {
  const listeners: Record<string, () => void> = {};
  const navigation = {
    isFocused: () => true,
    addListener: (event: string, listener: () => void) => {
      listeners[event] = listener;
      return () => delete listeners[event];
    },
  };
  const { UNSAFE_queryAllByType } = render(
    <NavigationContext.Provider value={navigation as any}>
      <LightStatusBar />
    </NavigationContext.Provider>,
  );
  expect(UNSAFE_queryAllByType(StatusBar).map(bar => bar.props.barStyle)).toEqual(['light-content']);

  act(() => listeners.blur());
  expect(UNSAFE_queryAllByType(StatusBar)).toHaveLength(0);

  act(() => listeners.focus());
  expect(UNSAFE_queryAllByType(StatusBar)).toHaveLength(1);
});

// Without this, a list or page takes the first tap while the keyboard is open just to close it, so the
// button or day the person pressed is silently ignored. It also happens to a form opened from the page.
it('every scroll area around a text field lets the first tap through', () => {
  const files = ['app', 'components'].flatMap(dir => screens(path.join(ROOT, dir)));
  const text = new Map(files.map(file => [file, fs.readFileSync(file, 'utf8')]));
  const imports = (file: string) => [...text.get(file)!.matchAll(/from '([@.][^']+)'/g)].flatMap(([, from]) => {
    const base = from.startsWith('@/') ? path.join(ROOT, from.slice(2)) : path.resolve(path.dirname(file), from);
    return [`${base}.tsx`, path.join(base, 'index.tsx')].filter(f => text.has(f));
  });
  const typing = new Set(files.filter(file => /<TextInput\b/.test(text.get(file)!)));
  for (let before = -1; before !== typing.size;) {
    before = typing.size;
    files.filter(file => imports(file).some(f => typing.has(f))).forEach(file => typing.add(file));
  }

  const broken: string[] = [];
  for (const file of typing) {
    const source = ts.createSourceFile(file, text.get(file)!, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (node: ts.Node) => {
      if (
        (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
        /(^|\.)(ScrollView|FlatList|SectionList)$/.test(node.tagName.getText()) &&
        !node.attributes.properties.some(p => ts.isJsxAttribute(p) && p.name.getText() === 'keyboardShouldPersistTaps')
      ) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart());
        broken.push(`${path.relative(ROOT, file)}:${line + 1}`);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(broken).toEqual([]);
});

function jsx(visit: (node: ts.JsxOpeningElement | ts.JsxSelfClosingElement, has: (name: string) => boolean) => boolean): string[] {
  const broken: string[] = [];
  for (const file of ['app', 'components'].flatMap(dir => screens(path.join(ROOT, dir)))) {
    const source = ts.createSourceFile(
      file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX,
    );
    const walk = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const has = (name: string) => node.attributes.properties.some(p => ts.isJsxAttribute(p) && p.name.getText() === name);
        if (visit(node, has)) {
          broken.push(`${path.relative(ROOT, file)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
        }
      }
      ts.forEachChild(node, walk);
    };
    walk(source);
  }
  return broken;
}

// Without onRequestClose, Android's back button does nothing while the pop-up is open.
it('the back button closes every pop-up', () => {
  expect(jsx((node, has) => node.tagName.getText() === 'Modal' && !has('onRequestClose'))).toEqual([]);
});

// A button that only shows an icon is read out as just "button".
it('every icon-only button has a name for screen readers', () => {
  expect(jsx((node, has) => {
    if (!/^(Pressable|TouchableOpacity)$/.test(node.tagName.getText()) || has('accessibilityLabel')) return false;
    const inside = ts.isJsxElement(node.parent)
      ? node.parent.children.filter(child => !(ts.isJsxText(child) && !child.text.trim()))
      : [];
    return inside.length === 1 && ts.isJsxSelfClosingElement(inside[0]) && inside[0].tagName.getText() === 'Ionicons';
  })).toEqual([]);
});
