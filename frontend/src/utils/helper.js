export const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

export const getInitials = (name) => {
    if (!name || typeof name !== 'string') return "";

    const words = name.trim().split(" ");
    let initials = "";

    for (let i = 0; i < Math.min(words.length, 2); i++) {
        if (words[i].length > 0) {
            initials += words[i][0];
        }
    }

    return initials.toUpperCase();
};

export const formatNoteDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";

    const day = d.getDate();
    const mod100 = day % 100;
    const suffix =
        mod100 >= 11 && mod100 <= 13
            ? "th"
            : ["th", "st", "nd", "rd"][day % 10] || "th";
    const month = d.toLocaleString("en-US", { month: "short" });

    return `${day}${suffix} ${month} ${d.getFullYear()}`;
};