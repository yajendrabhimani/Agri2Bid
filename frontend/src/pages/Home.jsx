import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from '../assets/logo.png'
import {
    FaGavel,
    FaHandshake,
    FaCloudSun,
    FaHandHoldingUsd,
    FaUserPlus,
    FaSeedling,
    FaRupeeSign,
    FaStore,
    FaSun,
    FaCloud,
    FaCloudRain,
    FaCheckCircle,
    FaGlobe,
    FaChevronDown,
    FaArrowRight,
    FaBars,
    FaTimes,
    FaPlus,
    FaMinus,
    FaEnvelope,
    FaPhoneAlt,
    FaMapMarkerAlt,
} from "react-icons/fa";
import { useAuth } from '@/context/AuthContext'
import { getDashboardPath } from '@/utils/roleRedirect'


/* ------------------------------------------------------------------ */
/* Text (English is the fallback for anything missing in hi / gu)      */
/* ------------------------------------------------------------------ */
const translations = {
    en: {
        nav_home: "Home",
        nav_features: "Features",
        nav_how: "How it works",
        nav_subsidy: "Subsidy",
        nav_weather: "Weather",
        login: "Login",
        hero_title: "Get a fair price for your crop, through live auctions",
        hero_desc:
            "List your crop, let buyers bid, and sell to the highest offer. Weather forecasts and government subsidy updates are on the same platform.",
        start_selling: "Start selling",
        start_buying: "Start buying",
        features_title: "Everything a farmer needs in one place",
        features_sub:
            "Sell your crop, check the weather and find government schemes without switching apps.",
        features: [
            ["Live auctions", "Buyers bid in real time, so your crop goes to the highest offer."],
            ["Direct trading", "Deal with buyers directly and skip the middlemen."],
            ["Weather forecast", "Plan sowing, harvest and transport with a local forecast."],
            ["Subsidy updates", "See the latest government schemes for farmers."],
        ],
        how_title: "How it works",
        steps: [
            ["Register", "Sign up as a farmer or buyer and verify your email."],
            ["List your crop", "Add crop details, photos and a base price."],
            ["Receive bids", "Buyers bid while the auction is running."],
            ["Sell and get paid", "Sell to the highest bid and receive payment."],
        ],
        faq_title: "Common questions",
        cta_title: "Ready to sell your crop?",
    },
    hi: {
        nav_home: "होम",
        nav_features: "सुविधाएँ",
        nav_how: "यह कैसे काम करता है",
        nav_subsidy: "सब्सिडी",
        nav_weather: "मौसम",
        login: "लॉगिन",
        hero_title: "लाइव नीलामी से अपनी फसल का उचित दाम पाएं",
        hero_desc:
            "अपनी फसल लिस्ट करें, खरीदारों को बोली लगाने दें और सबसे ऊँची बोली पर बेचें। मौसम पूर्वानुमान और सरकारी सब्सिडी की जानकारी भी इसी प्लेटफ़ॉर्म पर है।",
        start_selling: "बेचना शुरू करें",
        start_buying: "खरीदना शुरू करें",
        features_title: "किसान को जो कुछ चाहिए, एक ही जगह",
        features_sub:
            "फसल बेचें, मौसम देखें और सरकारी योजनाएँ खोजें, वो भी बिना ऐप बदले।",
        features: [
            ["लाइव नीलामी", "खरीदार रीयल टाइम में बोली लगाते हैं, इसलिए आपकी फसल सबसे ऊँची बोली पर बिकती है।"],
            ["सीधा व्यापार", "बिचौलियों के बिना सीधे खरीदारों से सौदा करें।"],
            ["मौसम पूर्वानुमान", "बुवाई, कटाई और ढुलाई की योजना स्थानीय पूर्वानुमान से बनाएं।"],
            ["सब्सिडी की जानकारी", "किसानों के लिए नवीनतम सरकारी योजनाएँ देखें।"],
        ],
        how_title: "यह कैसे काम करता है",
        steps: [
            ["रजिस्टर करें", "किसान या खरीदार के रूप में साइन अप करें और ईमेल सत्यापित करें।"],
            ["फसल लिस्ट करें", "फसल का विवरण, फोटो और आधार मूल्य जोड़ें।"],
            ["बोलियाँ पाएं", "नीलामी चलने तक खरीदार बोली लगाते हैं।"],
            ["बेचें और भुगतान पाएं", "सबसे ऊँची बोली पर बेचें और भुगतान प्राप्त करें।"],
        ],
        cta_title: "अपनी फसल बेचने के लिए तैयार हैं?",
    },
    gu: {
        nav_home: "હોમ",
        nav_features: "સુવિધાઓ",
        nav_how: "તે કેવી રીતે કામ કરે છે",
        nav_subsidy: "સબસિડી",
        nav_weather: "હવામાન",
        login: "લૉગિન",
        hero_title: "લાઇવ હરાજી દ્વારા તમારા પાકનો વાજબી ભાવ મેળવો",
        hero_desc:
            "તમારો પાક લિસ્ટ કરો, ખરીદદારોને બોલી લગાવવા દો અને સૌથી ઊંચી બોલીએ વેચો. હવામાન આગાહી અને સરકારી સબસિડીની માહિતી પણ આ જ પ્લેટફોર્મ પર મળે છે.",
        start_selling: "વેચવાનું શરૂ કરો",
        start_buying: "ખરીદવાનું શરૂ કરો",
        features_title: "ખેડૂતને જોઈતું બધું એક જ જગ્યાએ",
        features_sub:
            "પાક વેચો, હવામાન જુઓ અને સરકારી યોજનાઓ શોધો, એપ બદલ્યા વગર.",
        features: [
            ["લાઇવ હરાજી", "ખરીદદારો રીઅલ ટાઇમમાં બોલી લગાવે છે, એટલે તમારો પાક સૌથી ઊંચી બોલીએ વેચાય છે."],
            ["સીધો વેપાર", "વચેટિયા વગર સીધા ખરીદદારો સાથે સોદો કરો."],
            ["હવામાન આગાહી", "વાવણી, લણણી અને પરિવહનનું આયોજન સ્થાનિક આગાહીથી કરો."],
            ["સબસિડી માહિતી", "ખેડૂતો માટે નવીનતમ સરકારી યોજનાઓ જુઓ."],
        ],
        how_title: "તે કેવી રીતે કામ કરે છે",
        steps: [
            ["રજિસ્ટર કરો", "ખેડૂત અથવા ખરીદદાર તરીકે સાઇન અપ કરો અને ઇમેઇલ ચકાસો."],
            ["પાક લિસ્ટ કરો", "પાકની વિગતો, ફોટા અને બેઝ પ્રાઇસ ઉમેરો."],
            ["બોલીઓ મેળવો", "હરાજી ચાલે ત્યાં સુધી ખરીદદારો બોલી લગાવે છે."],
            ["વેચો અને ચુકવણી મેળવો", "સૌથી ઊંચી બોલીએ વેચો અને ચુકવણી મેળવો."],
        ],
        cta_title: "તમારો પાક વેચવા તૈયાર છો?",
    },
};

const LANGUAGES = [
    { code: "en", label: "English" },
    { code: "hi", label: "हिंदी" },
    { code: "gu", label: "ગુજરાતી" },
];

const FEATURE_ICONS = [FaGavel, FaHandshake, FaCloudSun, FaHandHoldingUsd];
const STEP_ICONS = [FaUserPlus, FaSeedling, FaGavel, FaRupeeSign];

// Features grid: dark, light / light, dark. Dark tiles are the wide ones.
const FEATURE_STYLES = [
    { span: "lg:col-span-2", dark: true },
    { span: "", dark: false },
    { span: "", dark: false },
    { span: "lg:col-span-2", dark: true },
];

const FAQS = [
    [
        "What is Agri2Bid?",
        "Agri2Bid is an online marketplace where farmers sell crops directly to buyers through transparent, time-limited auctions.",
    ],
    [
        "How is this different from a regular market?",
        "You deal directly with buyers, you can see every bid as it comes in, and the price is set by competing offers instead of a middleman.",
    ],
    ["What can I buy or sell here?", "Grains, fruits and vegetables."],
    [
        "Are the sellers verified?",
        "Yes. Sellers go through an identity and farm check before they can list a crop.",
    ],
];

const FOOTER_LINKS = [
    ["Features", "#features"],
    ["How it works", "#how-it-works"],
    ["Common questions", "#faq"],
    ["Login", "/login"],
];

/* ------------------------------------------------------------------ */
/* Animations. Everything that moves sits inside the "no-preference"   */
/* media query, so visitors who turn motion off see the final state.   */
/* ------------------------------------------------------------------ */
const STYLES = `
@keyframes bidIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
}
@keyframes livePulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.35; }
}
@keyframes heroIn {
    from { opacity: 0; transform: translateY(26px); }
    to { opacity: 1; transform: none; }
}
@keyframes glowDrift {
    0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-4%, 5%, 0) scale(1.1); }
}

@media (prefers-reduced-motion: no-preference) {
    .bid-in { animation: bidIn 0.45s ease-out; }
    .live-dot { animation: livePulse 1.6s ease-in-out infinite; }

    /* Page-load sequence for the hero */
    .hero-in {
        animation: heroIn 0.9s cubic-bezier(0.22, 1, 0.36, 1) backwards;
        animation-delay: var(--d, 0ms);
    }
    .glow-drift { animation: glowDrift 16s ease-in-out infinite; }

    /* Scroll reveals: the parent gets ".in" when it enters the screen */
    .rv-c {
        opacity: 0;
        transform: translateY(28px);
        transition: opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.8s cubic-bezier(0.22, 1, 0.36, 1);
        transition-delay: var(--d, 0ms);
    }
    .in .rv-c { opacity: 1; transform: none; }

    .bar-in {
        clip-path: inset(0 100% 0 0 round 0.5rem);
        transition: clip-path 0.9s cubic-bezier(0.22, 1, 0.36, 1);
        transition-delay: calc(var(--d, 0ms) + 450ms + var(--i, 0) * 160ms);
    }
    .in .bar-in { clip-path: inset(0 0 0 0 round 0.5rem); }

    .pop-in {
        opacity: 0;
        transform: scale(0.5);
        transition: opacity 0.4s ease, transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
        transition-delay: calc(var(--d, 0ms) + 300ms + var(--i, 0) * 110ms);
    }
    .in .pop-in { opacity: 1; transform: none; }

    .slide-in {
        opacity: 0;
        transform: translateX(18px);
        transition: opacity 0.6s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
        transition-delay: calc(var(--d, 0ms) + 450ms + var(--i, 0) * 150ms);
    }
    .in .slide-in { opacity: 1; transform: none; }

    .draw-x {
        transform: scaleX(0);
        transform-origin: left;
        transition: transform 1.2s cubic-bezier(0.65, 0, 0.35, 1);
        transition-delay: calc(var(--d, 0ms) + 350ms);
    }
    .in .draw-x { transform: scaleX(1); }

    .draw-y {
        transform: scaleY(0);
        transform-origin: top;
        transition: transform 1.2s cubic-bezier(0.65, 0, 0.35, 1);
        transition-delay: 350ms;
    }
    .in .draw-y { transform: scaleY(1); }
}
`;

/* Adds true once the element has scrolled into view (runs one time) */
const useInView = (threshold = 0.12) => {
    const ref = useRef(null);
    const [seen, setSeen] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || seen) return;

        if (!("IntersectionObserver" in window)) {
            setSeen(true);
            return;
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setSeen(true);
                    io.disconnect();
                }
            },
            { threshold }
        );

        io.observe(el);
        return () => io.disconnect();
    }, [seen, threshold]);

    return [ref, seen];
};

/* ------------------------------------------------------------------ */
/* Feature tile pictures (plain shapes, sample data)                   */
/* ------------------------------------------------------------------ */
const LADDER = [
    ["₹22,000", "62%"],
    ["₹22,300", "78%"],
    ["₹22,800", "100%"],
];

const BidLadder = () => (
    <div aria-hidden="true" className="w-full space-y-2 md:w-[280px] md:shrink-0">
        {LADDER.map(([amount, width], i) => {
            const isTop = i === LADDER.length - 1;

            return (
                <div
                    key={amount}
                    style={{ width, "--i": i }}
                    className={`bar-in flex h-10 items-center justify-end rounded-lg px-3 text-sm font-semibold tabular-nums ${isTop ? "bg-[#e9b949] text-[#173223]" : "bg-white/10 text-white/80"
                        }`}
                >
                    {amount}
                </div>
            );
        })}
    </div>
);

const TradeLine = () => (
    <div aria-hidden="true" className="flex items-center gap-3">
        <span
            style={{ "--i": 0 }}
            className="pop-in flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#2c5f41]"
        >
            <FaSeedling />
        </span>
        <span className="draw-x flex-1 border-t-2 border-dashed border-[#2c5f41]/40" />
        <span
            style={{ "--i": 4 }}
            className="pop-in flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#2c5f41]"
        >
            <FaStore />
        </span>
    </div>
);

const WEATHER_ICONS = [FaSun, FaCloudSun, FaCloud, FaCloudRain, FaSun];

const WeatherRow = () => (
    <div aria-hidden="true" className="flex gap-2">
        {WEATHER_ICONS.map((Icon, i) => (
            <span
                key={i}
                style={{ "--i": i }}
                className="pop-in flex h-11 flex-1 items-center justify-center rounded-xl bg-white text-[#2c5f41]"
            >
                <Icon />
            </span>
        ))}
    </div>
);

const SCHEME_ROWS = ["75%", "60%", "85%"];

const SchemeList = () => (
    <div aria-hidden="true" className="w-full space-y-2 md:w-[280px] md:shrink-0">
        {SCHEME_ROWS.map((width, i) => (
            <div
                key={i}
                style={{ "--i": i }}
                className="slide-in flex h-10 items-center gap-3 rounded-lg bg-white/10 px-3"
            >
                <FaCheckCircle className="shrink-0 text-[#e9b949]" />
                <span className="h-2 rounded-full bg-white/30" style={{ width }} />
            </div>
        ))}
    </div>
);

const FEATURE_VISUALS = [BidLadder, TradeLine, WeatherRow, SchemeList];

/* ------------------------------------------------------------------ */
/* Look and feel                                                       */
/* ------------------------------------------------------------------ */
// ink #17261d | forest #2c5f41 | deep #173223 | mist #f2f8f2 | line #e3ece3 | wheat #e9b949
const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2c5f41]";

const lightFocus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const navLinkClass = (active) =>
    `relative py-1 text-lg font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-[#2c5f41] after:transition-transform after:duration-300 ${active
        ? "text-[#2c5f41] after:scale-x-100"
        : "text-[#3f4f45] after:scale-x-0 hover:text-[#2c5f41] hover:after:scale-x-100"
    } ${focusRing}`;

// Hash links scroll on this page, other links use the router
const NavAnchor = ({ href, className, onClick, children }) =>
    href.startsWith("#") ? (
        <a href={href} className={className} onClick={onClick}>
            {children}
        </a>
    ) : (
        <Link to={href} className={className} onClick={onClick}>
            {children}
        </Link>
    );

/* ------------------------------------------------------------------ */
/* Hero lot board: three sample auction lots you can bid on            */
/* (sample data only, not connected to the backend)                    */
/* ------------------------------------------------------------------ */
const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

const LOTS = [
    { id: 104, name: "Wheat", qty: "500 Kg", start: 22000, step: 250, dur: 287 },
    { id: 117, name: "Cumin", qty: "200 Kg", start: 38500, step: 500, dur: 412 },
    { id: 121, name: "Groundnut", qty: "400 Kg", start: 26400, step: 200, dur: 355 },
];

const STATUS = {
    open: ["Open", "bg-[#eef2ee] text-[#55655b]"],
    lead: ["You lead", "bg-[#d9f3df] text-[#1c6b3a]"],
    outbid: ["Outbid", "bg-[#fde7d9] text-[#9a3b12]"],
};

const clock = (secs) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

const LotBoard = () => {
    const [lots, setLots] = useState(() =>
        LOTS.map((l) => ({ ...l, bid: l.start, status: "open" }))
    );
    const [tick, setTick] = useState(0);
    const rival = useRef(0);

    useEffect(() => {
        const second = setInterval(() => setTick((n) => n + 1), 1000);

        // A rival buyer raises one lot every few seconds
        const rivalBid = setInterval(() => {
            const i = rival.current++ % LOTS.length;

            setLots((prev) =>
                prev.map((l, idx) => {
                    if (idx !== i) return l;

                    const next = l.bid + l.step;

                    return next > l.start + l.step * 10
                        ? { ...l, bid: l.start, status: "open" }
                        : {
                            ...l,
                            bid: next,
                            status: l.status === "lead" ? "outbid" : l.status,
                        };
                })
            );
        }, 3500);

        return () => {
            clearInterval(second);
            clearInterval(rivalBid);
        };
    }, []);

    const placeBid = (i) =>
        setLots((prev) =>
            prev.map((l, idx) =>
                idx === i ? { ...l, bid: l.bid + l.step, status: "lead" } : l
            )
        );

    return (
        <div>
            <p
                style={{ "--d": "380ms" }}
                className="hero-in mb-6 flex items-center justify-center gap-2 text-white/70"
            >
                <span className="live-dot h-2.5 w-2.5 rounded-full bg-[#4fd08a]" />
                Sample lots. Tap Bid to try it.
            </p>

            <ul className="grid gap-6 text-left md:grid-cols-3">
                {lots.map((lot, i) => {
                    const [label, pill] = STATUS[lot.status];
                    const left = lot.dur - (tick % lot.dur);

                    return (
                        <li
                            key={lot.id}
                            style={{ "--d": `${460 + i * 130}ms` }}
                            className="hero-in relative rounded-2xl bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_26px_44px_-22px_rgba(0,0,0,0.65)]"
                        >
                            {/* Ticket notches */}
                            <span
                                aria-hidden="true"
                                className="absolute -left-3 top-[99px] h-6 w-6 rounded-full bg-[#173223]"
                            />
                            <span
                                aria-hidden="true"
                                className="absolute -right-3 top-[99px] h-6 w-6 rounded-full bg-[#173223]"
                            />

                            <div className="flex h-28 flex-col justify-between border-b-2 border-dashed border-[#d6e3d6] p-6 pb-4">
                                <div className="flex items-center justify-between text-sm text-[#6b7a70]">
                                    <span>Lot {lot.id}</span>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill}`}
                                    >
                                        {label}
                                    </span>
                                </div>

                                <div className="flex items-baseline justify-between gap-3">
                                    <p className="text-2xl font-bold text-[#17261d]">
                                        {lot.name}
                                    </p>
                                    <p className="text-[#55655b]">{lot.qty}</p>
                                </div>
                            </div>

                            <div className="p-6 pt-5">
                                <div className="flex items-end justify-between gap-3">
                                    <div>
                                        <p className="text-sm text-[#6b7a70]">Current bid</p>
                                        <p
                                            key={lot.bid}
                                            className="bid-in text-3xl font-bold tabular-nums text-[#17261d]"
                                        >
                                            {money(lot.bid)}
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <p className="text-sm text-[#6b7a70]">Ends in</p>
                                        <p className="text-lg font-semibold tabular-nums text-[#17261d]">
                                            {clock(left)}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => placeBid(i)}
                                    aria-label={`Place a sample bid of ${money(lot.step)} more on ${lot.name}`}
                                    className={`mt-5 w-full rounded-full bg-[#2c5f41] py-2.5 text-lg font-semibold text-white transition hover:bg-[#173223] active:scale-[0.98] ${focusRing}`}
                                >
                                    Bid +{money(lot.step)}
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
const Home = () => {
    const [lang, setLang] = useState(() => {
        try {
            return localStorage.getItem("lang") || "en";
        } catch {
            return "en";
        }
    });
    const [menuOpen, setMenuOpen] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);
    const [scrolled, setScrolled] = useState(false);

    const { isAuthenticated, role, logout } = useAuth()
    const [active, setActive] = useState("home");
    const navigate = useNavigate()

    const [featRef, featIn] = useInView();
    const [howRef, howIn] = useInView();
    const [faqRef, faqIn] = useInView();
    const [ctaRef, ctaIn] = useInView(0.3);

    const t = { ...translations.en, ...translations[lang] };

    // Smooth scrolling for the # links while this page is open
    useEffect(() => {
        document.documentElement.style.scrollBehavior = "smooth";
        return () => {
            document.documentElement.style.scrollBehavior = "";
        };
    }, []);

    // Tell the browser and screen readers which language is showing
    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    // Header shadow after scrolling
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Highlight the nav link of the section on screen
    useEffect(() => {
        if (!("IntersectionObserver" in window)) return;

        const sections = ["home", "features", "how-it-works", "faq"]
            .map((id) => document.getElementById(id))
            .filter(Boolean);

        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (e.isIntersecting) setActive(e.target.id);
                });
            },
            { rootMargin: "-45% 0px -50% 0px" }
        );

        sections.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);

    // Close the mobile menu with Escape
    useEffect(() => {
        if (!menuOpen) return;
        const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    const changeLanguage = (code) => {
        setLang(code);
        try {
            localStorage.setItem("lang", code);
        } catch {
            /* ignore */
        }
    };


    const navItems = [
        [t.nav_home, "#home"],
        [t.nav_features, "#features"],
        [t.nav_how, "#how-it-works"],
        ["Dashboard", isAuthenticated ? getDashboardPath(role) : "/login"],
    ]

    const headingBase = "!font-bold !leading-tight !text-[#17261d]";

    const mobileNavItems = isAuthenticated
        ? [...navItems, ["Logout", null]]
        : [...navItems, [t.login, "/login"]]

    return (
        <div className="font-['Baloo_Bhai_2','Baloo_2',sans-serif] leading-relaxed text-[#55655b]">
            <style>{STYLES}</style>

            {/* ============================ HEADER ============================ */}
            <header
                className={`sticky top-0 z-50 border-b bg-white/90 backdrop-blur transition-shadow duration-300 ${scrolled
                    ? "border-[#e3ece3] shadow-[0_6px_24px_-10px_rgba(23,50,35,0.3)]"
                    : "border-transparent"
                    }`}
            >
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:grid lg:grid-cols-[1fr_auto_1fr]">
                    <a href="#home" className={`justify-self-start ${focusRing}`}>
                        <img
                            src={logo}
                            alt="Agri2Bid Logo"
                            className="w-16 h-16 mx-auto object-contain"
                        />
                    </a>

                    <nav className="hidden items-center gap-9 lg:flex">
                        {navItems.map(([label, href]) => (
                            <NavAnchor
                                key={label}
                                href={href}
                                className={navLinkClass(href === `#${active}`)}
                            >
                                {label}
                            </NavAnchor>
                        ))}
                    </nav>

                    <div className="flex items-center justify-end gap-3">
                        <label className="relative flex items-center">
                            <FaGlobe
                                size={14}
                                className="pointer-events-none absolute left-3 text-[#2c5f41]"
                            />
                            <select
                                value={lang}
                                onChange={(e) => changeLanguage(e.target.value)}
                                aria-label="Language"
                                className={`cursor-pointer appearance-none rounded-full border border-[#cfe0cf] bg-white py-1.5 pl-9 pr-8 text-base font-medium text-[#2c5f41] transition hover:border-[#2c5f41] ${focusRing}`}
                            >
                                {LANGUAGES.map((l) => (
                                    <option key={l.code} value={l.code}>
                                        {l.label}
                                    </option>
                                ))}
                            </select>
                            <FaChevronDown
                                size={10}
                                className="pointer-events-none absolute right-3 text-[#2c5f41]"
                            />
                        </label>

                        {isAuthenticated ? (
                            <div className="hidden items-center gap-2 sm:flex">
                                {/* <Link
                                    to={getDashboardPath(role)}
                                    className={`rounded-full border border-[#2c5f41] px-5 py-1.5 text-lg font-semibold text-[#2c5f41] transition hover:bg-[#e8f3e8] ${focusRing}`}
                                >
                                    Dashboard
                                </Link> */}

                                <button
                                    onClick={() => {
                                        logout(),
                                        navigate("/login")
                                    }}
                                    className={`rounded-full bg-[#2c5f41] px-5 py-1.5 text-lg font-semibold text-white transition hover:bg-[#173223] ${focusRing}`}
                                >
                                    Logout
                                </button>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className={`hidden rounded-full bg-[#2c5f41] px-5 py-1.5 text-lg font-semibold text-white transition hover:bg-[#173223] sm:inline-block ${focusRing}`}
                            >
                                {t.login}
                            </Link>
                        )}

                        <button
                            onClick={() => setMenuOpen((o) => !o)}
                            aria-label="Menu"
                            aria-expanded={menuOpen}
                            className={`text-[#2c5f41] lg:hidden ${focusRing}`}
                        >
                            {menuOpen ? <FaTimes size={22} /> : <FaBars size={22} />}
                        </button>
                    </div>
                </div>

                {menuOpen && (
                    <div className="border-t border-[#e3ece3] bg-white lg:hidden">
                        <ul className="mx-auto flex max-w-6xl flex-col px-5 py-2">

                            {mobileNavItems.map(([label, href]) => (
                                <li
                                    key={label}
                                    className="border-b border-[#f0f4f0] last:border-b-0"
                                >
                                    {label === "Logout" ? (
                                        <button
                                            onClick={() => {
                                                logout()
                                                setMenuOpen(false)
                                            }}
                                            className="block w-full py-3 text-left text-lg font-medium text-[#3f4f45]"
                                        >
                                            Logout
                                        </button>
                                    ) : (
                                        <NavAnchor
                                            href={href}
                                            onClick={() => setMenuOpen(false)}
                                            className="block py-3 text-lg font-medium text-[#3f4f45]"
                                        >
                                            {label}
                                        </NavAnchor>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </header>

            {/* ============================= HERO ============================= */}
            <section
                id="home"
                className="relative scroll-mt-16 overflow-hidden bg-[#173223]"
            >
                {/* Slow wheat glow and faint crop-row lines */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 flex justify-center"
                >
                    <div className="glow-drift h-[520px] w-[860px] max-w-full bg-[radial-gradient(closest-side,rgba(233,185,73,0.17),transparent)]" />
                </div>
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[repeating-linear-gradient(90deg,#fff_0_1px,transparent_1px_64px)]"
                />

                <div className="relative mx-auto max-w-6xl px-5 pb-24 pt-16 text-center lg:pt-24">
                    <h1
                        style={{ "--d": "0ms" }}
                        className="hero-in mx-auto max-w-5xl !text-4xl !font-extrabold !leading-[1.08] !text-white sm:!text-5xl lg:!text-6xl xl:!text-7xl"
                    >
                        {t.hero_title}
                    </h1>

                    <p
                        style={{ "--d": "120ms" }}
                        className="hero-in mx-auto mt-6 max-w-5xl text-xl leading-relaxed text-white/75"
                    >
                        {t.hero_desc}
                    </p>

                    <div
                        style={{ "--d": "240ms" }}
                        className="hero-in mt-9 flex flex-wrap items-center justify-center gap-4"
                    >
                        <Link
                            to="/farmer/create-auction"
                            className={`group inline-flex items-center justify-center gap-2 rounded-full bg-[#e9b949] px-7 py-3 text-lg font-semibold text-[#173223] transition hover:bg-[#f0c75f] ${lightFocus}`}
                        >
                            {t.start_selling}
                            <FaArrowRight
                                size={14}
                                className="transition-transform duration-300 group-hover:translate-x-1"
                            />
                        </Link>

                        <Link
                            to="/auctions"
                            className={`inline-flex items-center justify-center rounded-full border-2 border-white/80 px-7 py-[10px] text-lg font-semibold text-white transition hover:bg-white hover:text-[#173223] ${lightFocus}`}
                        >
                            {t.start_buying}
                        </Link>

                        {/* <Link
                            to={`/admin/auctions/${auction._id}`}
                            state={{ from: "/admin/dashboard" }}
                        >
                            View Auction
                        </Link> */}
                    </div>

                    <div className="mt-16">
                        <LotBoard />
                    </div>
                </div>
            </section>

            {/* =========================== FEATURES =========================== */}
            <section id="features" className="scroll-mt-16 bg-white py-24">
                <div
                    ref={featRef}
                    className={`mx-auto max-w-6xl px-5 ${featIn ? "in" : ""}`}
                >
                    <div className="mx-auto max-w-2xl text-center">
                        <h2
                            style={{ "--d": "0ms" }}
                            className={`rv-c !text-3xl sm:!text-4xl ${headingBase}`}
                        >
                            {t.features_title}
                        </h2>
                        <p
                            style={{ "--d": "100ms" }}
                            className="rv-c mt-4 text-lg"
                        >
                            {t.features_sub}
                        </p>
                    </div>

                    <div className="mt-14 grid gap-5 lg:grid-cols-3">
                        {t.features.map(([title, desc], i) => {
                            const Icon = FEATURE_ICONS[i];
                            const Visual = FEATURE_VISUALS[i];
                            const { span, dark } = FEATURE_STYLES[i];

                            return (
                                <div
                                    key={title}
                                    style={{ "--d": `${180 + i * 120}ms` }}
                                    className={`rv-c ${span}`}
                                >
                                    <div
                                        className={`flex h-full min-h-[280px] flex-col justify-between gap-8 rounded-3xl p-8 transition duration-300 hover:-translate-y-1 hover:shadow-[0_26px_40px_-26px_rgba(23,50,35,0.55)] ${dark ? "bg-[#173223]" : "bg-[#e8f3e8]"
                                            } ${span ? "md:flex-row md:items-center" : ""}`}
                                    >
                                        <div className="max-w-sm">
                                            <span
                                                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${dark
                                                    ? "bg-[#e9b949] text-[#173223]"
                                                    : "bg-[#2c5f41] text-white"
                                                    }`}
                                            >
                                                <Icon size={20} />
                                            </span>

                                            <h3
                                                className={`mt-6 !text-2xl !font-bold ${dark ? "!text-white" : "!text-[#17261d]"
                                                    }`}
                                            >
                                                {title}
                                            </h3>

                                            <p
                                                className={`mt-2 text-lg ${dark ? "text-white/75" : "text-[#43544a]"
                                                    }`}
                                            >
                                                {desc}
                                            </p>
                                        </div>

                                        <Visual />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ========================= HOW IT WORKS ========================= */}
            <section id="how-it-works" className="scroll-mt-16 bg-[#f2f8f2] py-24">
                <div
                    ref={howRef}
                    className={`mx-auto max-w-6xl px-5 ${howIn ? "in" : ""}`}
                >
                    <h2
                        className={`rv-c text-center !text-3xl sm:!text-4xl ${headingBase}`}
                    >
                        {t.how_title}
                    </h2>

                    <ol className="relative mt-16 grid gap-8 lg:grid-cols-4 lg:gap-6">
                        {/* Connecting line: vertical on mobile, horizontal on desktop */}
                        <span
                            aria-hidden="true"
                            className="draw-y absolute bottom-6 left-[21px] top-6 w-0.5 bg-[#cfe0cf] lg:hidden"
                        />
                        <span
                            aria-hidden="true"
                            className="draw-x absolute left-[12.5%] right-[12.5%] top-[21px] hidden h-0.5 bg-[#cfe0cf] lg:block"
                        />

                        {t.steps.map(([title, desc], i) => {
                            const Icon = STEP_ICONS[i];

                            return (
                                <li
                                    key={title}
                                    style={{ "--d": `${150 + i * 170}ms` }}
                                    className="rv-c relative flex gap-4 lg:flex-col lg:items-center lg:gap-6 lg:text-center"
                                >
                                    <span className="pop-in relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2c5f41] text-lg font-bold text-white ring-8 ring-[#f2f8f2]">
                                        {i + 1}
                                    </span>

                                    <div className="flex-1 rounded-2xl border border-[#e3ece3] bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-[#2c5f41]/40 lg:w-full">
                                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f5e8] text-[#2c5f41] lg:mx-auto">
                                            <Icon size={18} />
                                        </span>
                                        <h3 className="mt-4 !text-xl !font-semibold !text-[#17261d]">
                                            {title}
                                        </h3>
                                        <p className="mt-1">{desc}</p>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            </section>

            {/* ============================== FAQ ============================== */}
            <section id="faq" className="scroll-mt-16 bg-white py-24">
                <div
                    ref={faqRef}
                    className={`mx-auto max-w-3xl px-5 ${faqIn ? "in" : ""}`}
                >
                    <h2
                        className={`rv-c text-center !text-3xl sm:!text-4xl ${headingBase}`}
                    >
                        {t.faq_title}
                    </h2>

                    <div className="mt-10 border-t border-[#e3ece3]">
                        {FAQS.map(([question, answer], i) => {
                            const isOpen = openFaq === i;

                            return (
                                <div
                                    key={question}
                                    style={{ "--d": `${120 + i * 90}ms` }}
                                    className="rv-c border-b border-[#e3ece3]"
                                >
                                    <button
                                        id={`faq-q-${i}`}
                                        onClick={() => setOpenFaq(isOpen ? null : i)}
                                        aria-expanded={isOpen}
                                        aria-controls={`faq-a-${i}`}
                                        className={`flex w-full items-center justify-between gap-4 py-5 text-left text-xl font-semibold text-[#17261d] transition-colors hover:text-[#2c5f41] ${focusRing}`}
                                    >
                                        <span>{question}</span>
                                        <span
                                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${isOpen
                                                ? "bg-[#2c5f41] text-white"
                                                : "bg-[#e8f5e8] text-[#2c5f41]"
                                                }`}
                                        >
                                            {isOpen ? <FaMinus size={12} /> : <FaPlus size={12} />}
                                        </span>
                                    </button>

                                    <div
                                        id={`faq-a-${i}`}
                                        role="region"
                                        aria-labelledby={`faq-q-${i}`}
                                        aria-hidden={!isOpen}
                                        className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                                            }`}
                                    >
                                        <div className="overflow-hidden">
                                            <p className="pb-5 text-lg">{answer}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ============================== CTA ============================== */}
            <section className="bg-white pb-24">
                <div
                    ref={ctaRef}
                    className={`mx-auto max-w-6xl px-5 ${ctaIn ? "in" : ""}`}
                >
                    <div className="rv-c rounded-3xl bg-[linear-gradient(135deg,#2c5f41_0%,#173223_100%)] px-6 py-16 text-center">
                        <h2 className="!text-3xl !font-bold !leading-tight !text-white sm:!text-4xl">
                            {t.cta_title}
                        </h2>

                        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                            <Link
                                to="/farmer/create-auction"
                                className={`group inline-flex items-center justify-center gap-2 rounded-full bg-[#e9b949] px-7 py-3 text-lg font-semibold text-[#173223] transition hover:bg-[#f0c75f] ${lightFocus}`}
                            >
                                {t.start_selling}
                                <FaArrowRight
                                    size={14}
                                    className="transition-transform duration-300 group-hover:translate-x-1"
                                />
                            </Link>

                            <Link
                                to="/auctions"
                                className={`inline-flex items-center justify-center rounded-full border-2 border-white/80 px-7 py-[10px] text-lg font-semibold text-white transition hover:bg-white hover:text-[#173223] ${lightFocus}`}
                            >
                                {t.start_buying}
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ============================= FOOTER ============================= */}
            <footer className="border-t border-[#e3ece3] bg-[#f2f8f2]">
                <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-3">
                    <div>
                        <img
                            src={logo}
                            alt="Agri2Bid Logo"
                            className="w-16 h-16 mx-auto object-contain"
                        />
                        <p className="mt-3 max-w-xs">
                            Empowering farmers through technology.
                        </p>
                    </div>

                    <div>
                        <h4 className="mb-4 !text-lg !font-bold !text-[#17261d]">Explore</h4>
                        <ul className="space-y-2">
                            {FOOTER_LINKS.map(([label, href]) => (
                                <li key={label}>
                                    <NavAnchor
                                        href={href}
                                        className="font-medium text-[#3f4f45] transition hover:text-[#2c5f41]"
                                    >
                                        {label}
                                    </NavAnchor>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h4 className="mb-4 !text-lg !font-bold !text-[#17261d]">Contact</h4>
                        <ul className="space-y-3">
                            <li className="flex items-center gap-3">
                                <FaEnvelope className="shrink-0 text-[#2c5f41]" />
                                <a
                                    href="mailto:support@agriauction.com"
                                    className="transition hover:text-[#2c5f41]"
                                >
                                    support@agriauction.com
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <FaPhoneAlt className="shrink-0 text-[#2c5f41]" />
                                <a
                                    href="tel:+919876543210"
                                    className="transition hover:text-[#2c5f41]"
                                >
                                    +91 98765 43210
                                </a>
                            </li>
                            <li className="flex items-center gap-3">
                                <FaMapMarkerAlt className="shrink-0 text-[#2c5f41]" />
                                Ahmedabad, Gujarat, India
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-[#e3ece3] py-5 text-center text-sm">
                    &copy; {new Date().getFullYear()} Agri2Bid. All rights reserved.
                </div>
            </footer>
        </div>
    );
};

export default Home;