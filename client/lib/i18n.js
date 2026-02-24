// E9: i18n (Internationalization) Architecture Stub
// This provides a minimal i18n utility. For full support,
// integrate next-intl or react-i18next.

const translations = {
    en: {
        nav: {
            events: 'Events',
            dashboard: 'Dashboard',
            createEvent: 'Create Event',
            login: 'Log In',
            signup: 'Sign Up',
            logout: 'Log Out',
            profile: 'Edit Profile',
            portfolio: 'My Portfolio',
        },
        home: {
            heroTitle: 'Your Campus. Your Arena.',
            heroSubtitle: 'Discover events, form teams, build projects, and compete.',
            search: 'Search events...',
            featured: 'Featured Events',
            allEvents: 'All Events',
        },
        event: {
            register: 'Register Now',
            registered: 'Already Registered',
            closed: 'Registration Closed',
            participants: 'participants',
            teams: 'teams',
            discussions: 'Discussions',
            submissions: 'Submissions',
            leaderboard: 'Leaderboard',
        },
        dashboard: {
            myEvents: 'My Events',
            myTeams: 'My Teams',
            requests: 'Requests',
            notifications: 'Notifications',
            certificates: 'Certificates',
        },
        common: {
            loading: 'Loading...',
            save: 'Save',
            cancel: 'Cancel',
            delete: 'Delete',
            submit: 'Submit',
            back: 'Back',
            next: 'Next',
        },
    },
    hi: {
        nav: {
            events: 'कार्यक्रम',
            dashboard: 'डैशबोर्ड',
            createEvent: 'इवेंट बनाएं',
            login: 'लॉग इन',
            signup: 'साइन अप',
            logout: 'लॉग आउट',
            profile: 'प्रोफ़ाइल संपादित करें',
            portfolio: 'मेरा पोर्टफोलियो',
        },
        home: {
            heroTitle: 'आपका कैंपस। आपका एरीना।',
            heroSubtitle: 'इवेंट खोजें, टीम बनाएं, प्रोजेक्ट बिल्ड करें, और प्रतिस्पर्धा करें।',
            search: 'इवेंट खोजें...',
            featured: 'फीचर्ड इवेंट्स',
            allEvents: 'सभी इवेंट्स',
        },
        event: {
            register: 'अभी रजिस्टर करें',
            registered: 'पहले से रजिस्टर्ड',
            closed: 'रजिस्ट्रेशन बंद',
            participants: 'प्रतिभागी',
            teams: 'टीमें',
            discussions: 'चर्चा',
            submissions: 'सबमिशन',
            leaderboard: 'लीडरबोर्ड',
        },
        dashboard: {
            myEvents: 'मेरे इवेंट्स',
            myTeams: 'मेरी टीमें',
            requests: 'अनुरोध',
            notifications: 'सूचनाएं',
            certificates: 'प्रमाणपत्र',
        },
        common: {
            loading: 'लोड हो रहा है...',
            save: 'सेव करें',
            cancel: 'रद्द करें',
            delete: 'हटाएं',
            submit: 'जमा करें',
            back: 'वापस',
            next: 'आगे',
        },
    },
};

export function t(key, locale = 'en') {
    const keys = key.split('.');
    let value = translations[locale] || translations.en;
    for (const k of keys) {
        value = value?.[k];
        if (!value) break;
    }
    return value || key;
}

export function getLocales() {
    return Object.keys(translations);
}

export default translations;
