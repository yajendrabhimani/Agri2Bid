import { useEffect, useRef, useState } from 'react';
import '../../components/splashScreen/splash_screen.css';

const MIN_MS = 2500;  // shortest time the animation stays on screen
const EXIT_MS = 700;  // must match the CSS fade-out duration

export default function SplashScreen({ onFinish }) {
    const [leaving, setLeaving] = useState(false);
    const finishRef = useRef(onFinish);
    finishRef.current = onFinish;

    // wait for the animation AND for the page to finish loading
    useEffect(() => {
        const start = performance.now();
        let timer;
        const begin = () => {
            timer = setTimeout(() => setLeaving(true), Math.max(0, MIN_MS - (performance.now() - start)));
        };
        if (document.readyState === 'complete') begin();
        else window.addEventListener('load', begin, { once: true });
        document.body.style.overflow = 'hidden';
        return () => {
            clearTimeout(timer);
            window.removeEventListener('load', begin);
            document.body.style.overflow = '';
        };
    }, []);

    useEffect(() => {
        if (!leaving) return;
        const t = setTimeout(() => finishRef.current?.(), EXIT_MS);
        return () => clearTimeout(t);
    }, [leaving]);

    return (
        <div className={`a2b-splash${leaving ? ' is-leaving' : ''}`} role="status" aria-label="Loading Agri2Bid">
            <div className="a2b-logo">
                <svg className="a2b-mark" viewBox="160 84 240 196" aria-hidden="true">
                    <g className="a2b-field">
                        <path className="a2b-band b1" d="M174 192C204 172 244 176 268 200L263 207C240 188 206 186 174 200Z" />
                        <path className="a2b-band b2" d="M174 208C205 194 240 200 262 222L256 229C236 211 206 207 174 216Z" />
                        <path className="a2b-band b3" d="M180 224C206 214 232 220 250 238C238 248 220 250 204 246C192 240 184 233 180 224Z" />
                    </g>
                    <g className="a2b-block">
                        <path d="M246 246h66l8 9H238z" />
                        <rect x="228" y="255" width="98" height="14" rx="4" />
                    </g>
                    <ellipse className="a2b-ripple" cx="277" cy="252" rx="34" ry="7" />
                    <g className="a2b-sprout">
                        <path className="a2b-stem" pathLength="1" d="M240 180V150" />
                        <path className="a2b-leaf l1" d="M240 150C226 136 226 113 240 96C254 113 254 136 240 150Z" />
                        <path className="a2b-leaf l2" d="M238 154C221 157 204 148 199 130C217 128 233 136 238 154Z" />
                        <path className="a2b-leaf l3" d="M242 154C259 157 276 148 281 130C263 128 247 136 242 154Z" />
                    </g>
                    <g transform="translate(385 238)"><g className="a2b-gavel"><g transform="rotate(40)">
                        <rect x="-112" y="-6.5" width="112" height="13" rx="6.5" />
                        <rect x="-132" y="-50" width="40" height="100" rx="9" />
                    </g></g></g>
                </svg>
                <div className="a2b-word" aria-hidden="true">
                    {'Agri2Bid'.split('').map((c, i) => (
                        <span key={i} style={{ '--i': i }}>{c}</span>
                    ))}
                </div>
            </div>
        </div>
    );
}
