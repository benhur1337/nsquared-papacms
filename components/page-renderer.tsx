import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { getFormById } from "@/lib/form-actions";
import { CmsForm } from "@/components/cms-form";
import { GalleryCarousel } from "@/components/gallery-carousel";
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

export function PageRenderer({
  document,
  surface = "page",
}: {
  document: PageDocument;
  surface?: RenderSurface;
}) {
  return <RenderNode node={document.root} surface={surface} />;
}

function RenderNode({ node, surface }: { node: PageNode; surface: RenderSurface }) {
  if (node.type === "heading") {
    return (
      <h1 style={getTypographyStyle(node)}>
        {node.props.text}
      </h1>
    );
  }

  if (node.type === "paragraph") {
    return <p style={getTypographyStyle(node)}>{node.props.text}</p>;
  }

  if (node.type === "image") {
    return (
      <Image
        alt={node.props.alt}
        height={toNextImageSize(node.props.height)}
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
        controls={node.props.controls}
        loop={node.props.loop}
        muted={node.props.muted}
        src={node.props.src}
        style={getVideoStyle(node)}
      />
    );
  }

  if (node.type === "gallery") {
    return <GalleryCarousel node={node} />;
  }

  if (node.type === "form") {
    return <FormBlock formId={node.props.formId} />;
  }

  if (node.type === "button") {
    if (node.props.href.startsWith("/")) {
      return (
        <Link className="cms-button" href={node.props.href} style={getButtonStyle(node)}>
          {node.props.text}
        </Link>
      );
    }

    return (
      <a className="cms-button" href={node.props.href} style={getButtonStyle(node)}>
        {node.props.text}
      </a>
    );
  }

  if (node.type === "container") {
    return (
      <Container
        className={containerClasses.container}
        node={node}
        style={getSizedContainerStyle(node)}
      >
        {node.children.map((child) => (
          <RenderNode key={child.id} node={child} surface={surface} />
        ))}
      </Container>
    );
  }

  if (node.type === "row" || node.type === "column") {
    return (
      <Container className={getFlexContainerClass(node)} node={node} style={getFlexStyle(node)}>
        {node.children.map((child) => (
          <RenderNode key={child.id} node={child} surface={surface} />
        ))}
      </Container>
    );
  }

  return (
    <Container
      className={containerClasses.section}
      node={node}
      style={getSizedContainerStyle(node)}
    >
      {node.children.map((child) => (
        <RenderNode key={child.id} node={child} surface={surface} />
      ))}
    </Container>
  );
}

async function FormBlock({ formId }: { formId: number | null }) {
  if (!formId) {
    return null;
  }

  const form = await getFormById(formId);

  if (!form) {
    return null;
  }

  return <CmsForm document={form.content} formId={form.id} />;
}

function Container({
  children,
  className,
  node,
  style,
}: {
  children: React.ReactNode;
  className: string;
  node: ContainerNode;
  style?: React.CSSProperties;
}) {
  const Tag = node.type === "section" ? "section" : "div";

  return (
    <Tag className={className} style={style}>
      {children}
    </Tag>
  );
}
