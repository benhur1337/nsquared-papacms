"use client";

import { useLayoutEffect, useRef } from "react";

export function EditableText({
  className,
  id,
  style,
  tag,
  text,
  onClick,
  onTextChange,
}: {
  className: string;
  id: string;
  style?: React.CSSProperties;
  tag: "h1" | "p";
  text: string;
  onClick?: (event: React.MouseEvent<HTMLHeadingElement | HTMLParagraphElement>) => void;
  onTextChange: (id: string, text: string) => void;
}) {
  const ref = useRef<HTMLHeadingElement | HTMLParagraphElement>(null);
  const initialText = useRef(text);
  const Tag = tag;

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element || document.activeElement === element || element.textContent === text) {
      return;
    }

    element.textContent = text;
  }, [text]);

  return (
    <Tag
      className={className}
      contentEditable
      onClick={onClick}
      onInput={(event) => {
        onTextChange(id, event.currentTarget.textContent ?? "");
      }}
      ref={(element) => {
        ref.current = element;

        if (element && element.dataset.initialized !== "true") {
          element.textContent = initialText.current;
          element.dataset.initialized = "true";
        }
      }}
      style={style}
      suppressContentEditableWarning
    />
  );
}
