import type { CSSProperties } from "react";
import type {
  BorderProps,
  ButtonNode,
  ColumnNode,
  ContainerBlockNode,
  GalleryNode,
  HeadingNode,
  ImageNode,
  ImageSize,
  ParagraphNode,
  RowNode,
  SectionNode,
  VideoNode,
} from "@/src/page-document";

// next/image requires numeric width/height props — percentages have no
// meaningful intrinsic pixel size, so fall back to a generic base. The
// visual size is governed entirely by getImageStyle below regardless.
export function toNextImageSize(size: ImageSize): number {
  return typeof size === "number" ? size : 1000;
}

function toCssLength(size: ImageSize): string {
  return typeof size === "number" ? `${size}px` : size;
}

export type RenderSurface = "page" | "preview";

export const headingClass = "text-2xl font-semibold";

export const containerClasses = {
  section: "flex w-full flex-col",
  container: "flex w-full flex-col",
  row: "flex w-full flex-row cms-row",
  column: "flex w-full flex-col",
};

export const alignItemsClasses = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};

export const justifyContentClasses = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
  around: "justify-around",
};

export function getFlexContainerClass(node: RowNode | ColumnNode) {
  return [
    containerClasses[node.type],
    alignItemsClasses[node.props.alignItems],
    justifyContentClasses[node.props.justifyContent],
  ].join(" ");
}

export function getBorderStyle(node: { props: BorderProps }): CSSProperties {
  return {
    borderStyle: "solid",
    borderWidth: node.props.borderWidth,
    borderColor: node.props.borderColor,
    borderRadius: node.props.borderRadius,
  };
}

export function getSizedContainerStyle(
  node: SectionNode | ContainerBlockNode,
): CSSProperties {
  return {
    ...getBorderStyle(node),
    width: node.props.width,
    height: node.props.height,
    gap: node.props.gap,
    padding: node.props.padding,
    margin: node.props.margin,
  };
}

export function getFlexStyle(node: RowNode | ColumnNode): CSSProperties {
  return {
    ...getBorderStyle(node),
    gap: node.props.gap,
    padding: node.props.padding,
    margin: node.props.margin,
  };
}

export function getTypographyStyle(
  node: HeadingNode | ParagraphNode | ButtonNode,
): CSSProperties {
  return {
    ...getBorderStyle(node),
    fontSize: node.props.fontSize,
    fontWeight: node.props.fontWeight,
    textAlign: node.props.textAlign,
    color: node.props.color,
  };
}

export function getImageStyle(node: ImageNode): CSSProperties {
  const { width, height } = node.props;
  const bothPixels = typeof width === "number" && typeof height === "number";

  return {
    ...getBorderStyle(node),
    width: toCssLength(width),
    // When both sides are plain pixel values, pin height to "auto" and
    // derive it from aspect-ratio instead — so if maxWidth ever shrinks the
    // image (narrow screens/containers), height scales down proportionally
    // rather than overflowing or distorting. A percentage size is already
    // container-relative and doesn't need this.
    height: bothPixels ? "auto" : toCssLength(height),
    maxWidth: "100%",
    ...(bothPixels ? { aspectRatio: `${width} / ${height}` } : {}),
    objectFit: node.props.objectFit,
  };
}

export function getVideoStyle(node: VideoNode): CSSProperties {
  return {
    ...getBorderStyle(node),
    width: node.props.width,
    height: node.props.height,
    maxWidth: "100%",
  };
}

export function getGalleryContainerStyle(node: GalleryNode): CSSProperties {
  return {
    ...getBorderStyle(node),
    width: node.props.width,
    height: node.props.height,
    maxWidth: "100%",
    position: "relative",
    overflow: "hidden",
  };
}

export function getButtonStyle(node: ButtonNode): CSSProperties {
  return {
    ...getTypographyStyle(node),
    backgroundColor: node.props.backgroundColor,
    "--cms-button-hover-color": node.props.hoverColor,
    "--cms-button-hover-background": node.props.hoverBackgroundColor,
    display: "inline-block",
    textDecoration: "none",
    padding: "0.75rem 1rem",
  } as CSSProperties;
}
