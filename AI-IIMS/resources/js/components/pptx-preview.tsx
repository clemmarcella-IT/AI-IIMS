import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PPTXViewer } from 'pptxviewjs';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PreviewStatus =
    | { kind: 'loading' }
    | { kind: 'ready'; slideCount: number }
    | { kind: 'error'; message: string };

export const isPptxSource = (source: string) =>
    /\.pptx(?:$|[?#])/i.test(source);

export function PptxPreview({
    src,
    title,
    className,
}: {
    src: string;
    title: string;
    className?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const viewerRef = useRef<PPTXViewer | null>(null);
    const [status, setStatus] = useState<PreviewStatus>({ kind: 'loading' });
    const [activeIndex, setActiveIndex] = useState(0);
    const [renderError, setRenderError] = useState<string | null>(null);

    useEffect(() => {
        let isActive = true;
        let viewer: PPTXViewer | null = null;
        viewerRef.current = null;
        setStatus({ kind: 'loading' });
        setActiveIndex(0);
        setRenderError(null);

        const loadPresentation = async () => {
            try {
                const response = await fetch(src, {
                    credentials: 'same-origin',
                });

                if (!response.ok) {
                    throw new Error(`Download failed (${response.status}).`);
                }

                const { PPTXViewer: Viewer } = await import('pptxviewjs');
                viewer = new Viewer({
                    canvas: canvasRef.current,
                    debug: false,
                    enableThumbnails: false,
                });
                await viewer.loadFile(await response.arrayBuffer());

                if (viewer.getSlideCount() < 1) {
                    throw new Error('The presentation contains no slides.');
                }

                if (!isActive) {
                    viewer.destroy();
                    return;
                }

                viewerRef.current = viewer;
                setStatus({
                    kind: 'ready',
                    slideCount: viewer.getSlideCount(),
                });
            } catch (error) {
                viewer?.destroy();

                if (isActive) {
                    setStatus({
                        kind: 'error',
                        message:
                            error instanceof Error
                                ? error.message
                                : 'The presentation could not be rendered.',
                    });
                }
            }
        };

        void loadPresentation();

        return () => {
            isActive = false;
            viewer?.destroy();

            if (viewerRef.current === viewer) {
                viewerRef.current = null;
            }
        };
    }, [src]);

    useEffect(() => {
        const viewer = viewerRef.current;
        const canvas = canvasRef.current;

        if (status.kind !== 'ready' || !viewer || !canvas) {
            return;
        }

        let isActive = true;

        void viewer.renderSlide(activeIndex, canvas).catch((error: unknown) => {
            if (isActive) {
                setRenderError(
                    error instanceof Error
                        ? error.message
                        : 'The slide could not be rendered.',
                );
            }
        });

        return () => {
            isActive = false;
        };
    }, [activeIndex, status]);

    return (
        <div className={cn('grid gap-3 rounded-lg border p-3', className)}>
            {status.kind === 'loading' && (
                <p className="rounded-md bg-muted p-4 text-sm" role="status">
                    Loading presentation preview…
                </p>
            )}
            {status.kind === 'error' && (
                <p
                    className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm"
                    role="alert"
                >
                    Preview unavailable: {status.message}
                </p>
            )}
            {renderError && (
                <p
                    className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm"
                    role="alert"
                >
                    Preview unavailable: {renderError}
                </p>
            )}
            <canvas
                ref={canvasRef}
                className={cn(
                    'h-auto w-full rounded-md bg-white',
                    status.kind !== 'ready' && 'hidden',
                )}
                aria-label={`${title}, slide ${activeIndex + 1}`}
                role="img"
            />
            {status.kind === 'ready' && !renderError && (
                <div className="flex items-center justify-between gap-3">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={activeIndex === 0}
                        onClick={() =>
                            setActiveIndex((index) => Math.max(index - 1, 0))
                        }
                        aria-label="Previous slide"
                    >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                        Previous
                    </Button>
                    <p
                        className="text-sm text-muted-foreground"
                        aria-live="polite"
                    >
                        Slide {activeIndex + 1} of {status.slideCount}
                    </p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={activeIndex >= status.slideCount - 1}
                        onClick={() =>
                            setActiveIndex((index) =>
                                Math.min(index + 1, status.slideCount - 1),
                            )
                        }
                        aria-label="Next slide"
                    >
                        Next
                        <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                </div>
            )}
            <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-fit items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
            >
                Open or download original presentation
                <ExternalLink className="size-4" aria-hidden="true" />
            </a>
        </div>
    );
}
