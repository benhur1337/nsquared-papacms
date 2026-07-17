"use client";

import { useDroppable } from "@dnd-kit/react";
import { ClipboardList } from "lucide-react";
import { EditableText } from "@/components/editable-text";
import { GalleryCarousel } from "@/components/gallery-carousel";
import Image from "next/image";
import {
  containerClasses,
  getButtonStyle,
  getFlexContainerClass,
  getFlexStyle,
  getImageStyle,
  getSizedContainerStyle,
  getTypographyStyle,
  getVideoStyle,
  toNextImageSize,
  type RenderSurface,
} from "@/components/page-renderer-shared";
import type { ContainerNode, PageDocument, PageNode } from "@/src/page-document";

export type FormSummary = {
  id: number;
  name: string;
};

export function EditablePageRenderer({
  document,
  forms = [],
  onSelect,
  onTextChange,
  selectedId,
  surface = "preview",
}: {
  document: PageDocument;
  forms?: FormSummary[];
  onSelect?: (id: string) => void;
  onTextChange?: (id: string, text: string) => void;
  selectedId?: string;
  surface?: RenderSurface;
}) {
  return (
    <RenderNode
      depth={0}
      forms={forms}
      node={document.root}
      onSelect={onSelect}
      onTextChange={onTextChange}
      selectedId={selectedId}
      surface={surface}
    />
  );
}

function RenderNode({
  depth,
  forms,
  node,
  onSelect,
  onTextChange,
  selectedId,
  surface,
}: {
  depth: number;
  forms: FormSummary[];
  node: PageNode;
  onSelect?: (id: string) => void;
  onTextChange?: (id: string, text: string) => void;
  selectedId?: string;
  surface: RenderSurface;
}) {
  const selectedClass = node.id === selectedId
    ? "outline outline-2 outline-dashed outline-zinc-950/30"
    : "outline outline-1 outline-transparent hover:outline-dashed hover:outline-zinc-300";

  function handleSelect(event: React.MouseEvent) {
    event.stopPropagation();
    onSelect?.(node.id);
  }

  if (node.type === "heading" || node.type === "paragraph") {
    const className = `${selectedClass} cursor-text focus:outline focus:outline-2 focus:outline-zinc-950`;

    return (
      <EditableText
        className={className}
        id={node.id}
        onClick={handleSelect}
        onTextChange={(id, text) => onTextChange?.(id, text)}
        tag={node.type === "heading" ? "h1" : "p"}
        text={node.props.text}
        style={getTypographyStyle(node)}
      />
    );
  }

  if (node.type === "image") {
    return (
      <Image
        alt={node.props.alt}
        className={`${selectedClass} cursor-pointer`}
        height={toNextImageSize(node.props.height)}
        onClick={handleSelect}
        src={node.props.src}
        style={getImageStyle(node)}
        unoptimized
        width={toNextImageSize(node.props.width)}
      />
    );
  }

  if (node.type === "video") {
    return (
      <video
        autoPlay={node.props.autoplay}
        className={`${selectedClass} cursor-pointer`}
        controls={node.props.controls}
        loop={node.props.loop}
        muted={node.props.muted}
        onClick={handleSelect}
        src={node.props.src}
        style={getVideoStyle(node)}
      />
    );
  }

  if (node.type === "gallery") {
    return (
      <GalleryCarousel
        className={`${selectedClass} cursor-pointer`}
        node={node}
        onClick={handleSelect}
      />
    );
  }

  if (node.type === "form") {
    const form = node.props.formId
      ? forms.find((candidate) => candidate.id === node.props.formId)
      : null;

    return (
      <div
        className={`${selectedClass} flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-5`}
        onClick={handleSelect}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-200 text-zinc-500">
          <ClipboardList className="h-4.5 w-4.5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-zinc-700">
            {form ? form.name : "Form"}
          </span>
          <span className="block text-xs text-zinc-500">
            {form ? "Rendered on the published page" : "Select a form in the inspector"}
          </span>
        </span>
      </div>
    );
  }

  if (node.type === "button") {
    return (
      <a
        className={`cms-button ${selectedClass} cursor-pointer`}
        href={node.props.href}
        onClick={(event) => {
          event.preventDefault();
          handleSelect(event);
        }}
        style={getButtonStyle(node)}
      >
        {node.props.text}
      </a>
    );
  }

  if (node.type === "container") {
    return (
      <Container
        className={`${containerClasses.container} ${selectedClass} cursor-pointer`}
        depth={depth}
        node={node}
        onClick={handleSelect}
        style={getSizedContainerStyle(node)}
      >
        {node.children.map((child) => (
          <RenderNode
            depth={depth + 1}
            forms={forms}
            key={child.id}
            node={child}
            onSelect={onSelect}
            onTextChange={onTextChange}
            selectedId={selectedId}
            surface={surface}
          />
        ))}
      </Container>
    );
  }

  if (node.type === "row" || node.type === "column") {
    return (
      <Container
        className={`${getFlexContainerClass(node)} ${selectedClass} cursor-pointer`}
        depth={depth}
        node={node}
        onClick={handleSelect}
        style={getFlexStyle(node)}
      >
        {node.children.map((child) => (
          <RenderNode
            depth={depth + 1}
            forms={forms}
            key={child.id}
            node={child}
            onSelect={onSelect}
            onTextChange={onTextChange}
            selectedId={selectedId}
            surface={surface}
          />
        ))}
      </Container>
    );
  }

  return (
    <Container
      className={`${containerClasses.section} ${selectedClass} cursor-pointer`}
      depth={depth}
      node={node}
      onClick={handleSelect}
      style={getSizedContainerStyle(node)}
    >
      {node.children.map((child) => (
        <RenderNode
          depth={depth + 1}
          forms={forms}
          key={child.id}
          node={child}
          onSelect={onSelect}
          onTextChange={onTextChange}
          selectedId={selectedId}
          surface={surface}
        />
      ))}
    </Container>
  );
}

function InsertionIndicator() {
  return (
    <div className="my-2 h-1 w-full shrink-0 rounded-full bg-blue-500" />
  );
}

function Container({
  children,
  className,
  depth,
  node,
  onClick,
  style,
}: {
  children: React.ReactNode;
  className: string;
  depth: number;
  node: ContainerNode;
  onClick?: (event: React.MouseEvent) => void;
  style?: React.CSSProperties;
}) {
  const Tag = node.type === "section" ? "section" : "div";
  const { ref, isDropTarget } = useDroppable({
    collisionPriority: depth + 1,
    id: `canvas-into-${node.id}`,
  });

  return (
    <Tag
      className={className}
      onClick={onClick}
      ref={ref}
      style={{
        ...style,
        ...(isDropTarget
          ? {
              outline: "2px dashed #3b82f6",
              outlineOffset: "-2px",
              backgroundColor: "rgba(59, 130, 246, 0.06)",
            }
          : {}),
      }}
    >
      {children}
      {isDropTarget ? <InsertionIndicator /> : null}
    </Tag>
  );
}
