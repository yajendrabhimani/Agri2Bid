import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Thin reading-progress line fixed at the very top of the screen.
 * It fills from left to right as the page scrolls down.
 *
 * Mount it ONCE inside <BrowserRouter> (for example in App.jsx),
 * and it shows on every page.
 */
const ScrollProgress = () => {
    const barRef = useRef(null);
    const { pathname } = useLocation();

    useEffect(() => {
        const bar = barRef.current;
        if (!bar) return;

        let frame = 0;

        const update = () => {
            frame = 0;

            const doc = document.documentElement;
            const max = doc.scrollHeight - doc.clientHeight;
            const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;

            // Reveal the bar from the left, so the colours stay fixed in place
            bar.style.clipPath = `inset(0 ${(1 - progress) * 100}% 0 0)`;
        };

        // One update per animation frame, no matter how fast the scroll events fire
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        update();

        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);

        // Page height changes when data loads or content opens, so measure again
        const observer =
            "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
        observer?.observe(document.body);

        return () => {
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            observer?.disconnect();
            if (frame) cancelAnimationFrame(frame);
        };
    }, [pathname]); // measure again when the user opens another page

    return (
        <div
            ref={barRef}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[100] h-[4px] w-full bg-[linear-gradient(90deg,#e9b949,#2fb36b)]"
            style={{ clipPath: "inset(0 100% 0 0)" }}
        />
    );
};

export default ScrollProgress;