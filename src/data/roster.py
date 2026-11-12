"""Master Player Roster registry and metadata lookup for badminton analytics.

Maintains canonical player names, ISO-3 country codes, handedness, and gender
attributes for world-elite badminton players across ShuttleSet and ShuttleSet22.
"""

from dataclasses import dataclass
from typing import Literal, Union


class UnmappedPlayerError(KeyError):
    """Raised when an unmapped or unknown player name is encountered in raw data."""
    pass


@dataclass(frozen=True)
class PlayerProfile:
    """Canonical representation of an elite badminton athlete."""
    canonical_name: str
    country_code: str  # ISO-3 country code
    dominant_hand: Literal["R", "L"]
    gender: Literal["M", "F"]


# Master Roster of international elite players
MASTER_ROSTER: dict[str, PlayerProfile] = {
    # --- Southeast Asian Players (INA, MAS, THA) ---
    # Indonesia (INA)
    "Anthony Sinisuka Ginting": PlayerProfile("Anthony Sinisuka Ginting", "INA", "R", "M"),
    "Jonatan Christie": PlayerProfile("Jonatan Christie", "INA", "R", "M"),
    "Chico Aura Dwi Wardoyo": PlayerProfile("Chico Aura Dwi Wardoyo", "INA", "R", "M"),
    "Gregoria Mariska Tunjung": PlayerProfile("Gregoria Mariska Tunjung", "INA", "R", "F"),
    # Malaysia (MAS)
    "Lee Zii Jia": PlayerProfile("Lee Zii Jia", "MAS", "R", "M"),
    "Liew Daren": PlayerProfile("Liew Daren", "MAS", "R", "M"),
    # Thailand (THA)
    "Kunlavut Vitidsarn": PlayerProfile("Kunlavut Vitidsarn", "THA", "R", "M"),
    "Ratchanok Intanon": PlayerProfile("Ratchanok Intanon", "THA", "R", "F"),
    "Busanan Ongbamrungphan": PlayerProfile("Busanan Ongbamrungphan", "THA", "R", "F"),
    "Pornpawee Chochuwong": PlayerProfile("Pornpawee Chochuwong", "THA", "R", "F"),
    "Supanida Katethong": PlayerProfile("Supanida Katethong", "THA", "L", "F"),

    # --- International Elite Opponents ---
    # Denmark (DEN)
    "Viktor Axelsen": PlayerProfile("Viktor Axelsen", "DEN", "R", "M"),
    "Anders Antonsen": PlayerProfile("Anders Antonsen", "DEN", "R", "M"),
    "Rasmus Gemke": PlayerProfile("Rasmus Gemke", "DEN", "R", "M"),
    "Hans-Kristian Solberg Vittinghus": PlayerProfile("Hans-Kristian Solberg Vittinghus", "DEN", "R", "M"),
    "Mia Blichfeldt": PlayerProfile("Mia Blichfeldt", "DEN", "R", "F"),
    "Line Christophersen": PlayerProfile("Line Christophersen", "DEN", "R", "F"),
    # Japan (JPN)
    "Kento Momota": PlayerProfile("Kento Momota", "JPN", "L", "M"),
    "Kodai Naraoka": PlayerProfile("Kodai Naraoka", "JPN", "R", "M"),
    "Kenta Nishimoto": PlayerProfile("Kenta Nishimoto", "JPN", "R", "M"),
    "Kanta Tsuneyama": PlayerProfile("Kanta Tsuneyama", "JPN", "R", "M"),
    "Akane Yamaguchi": PlayerProfile("Akane Yamaguchi", "JPN", "R", "F"),
    "Nozomi Okuhara": PlayerProfile("Nozomi Okuhara", "JPN", "R", "F"),
    "Aya Ohori": PlayerProfile("Aya Ohori", "JPN", "L", "F"),
    "Sayaka Takahashi": PlayerProfile("Sayaka Takahashi", "JPN", "L", "F"),
    # Chinese Taipei (TPE)
    "Chou Tien Chen": PlayerProfile("Chou Tien Chen", "TPE", "R", "M"),
    "Wang Tzu Wei": PlayerProfile("Wang Tzu Wei", "TPE", "R", "M"),
    "Tai Tzu Ying": PlayerProfile("Tai Tzu Ying", "TPE", "R", "F"),
    # China (CHN)
    "Chen Long": PlayerProfile("Chen Long", "CHN", "R", "M"),
    "Shi Yuqi": PlayerProfile("Shi Yuqi", "CHN", "R", "M"),
    "Lu Guangzu": PlayerProfile("Lu Guangzu", "CHN", "R", "M"),
    "Li Shi Feng": PlayerProfile("Li Shi Feng", "CHN", "R", "M"),
    "Zhao Junpeng": PlayerProfile("Zhao Junpeng", "CHN", "L", "M"),
    "Chen Yufei": PlayerProfile("Chen Yufei", "CHN", "R", "F"),
    "He Bingjiao": PlayerProfile("He Bingjiao", "CHN", "L", "F"),
    "Wang Zhiyi": PlayerProfile("Wang Zhiyi", "CHN", "R", "F"),
    "Han Yue": PlayerProfile("Han Yue", "CHN", "R", "F"),
    # India (IND)
    "Kidambi Srikanth": PlayerProfile("Kidambi Srikanth", "IND", "R", "M"),
    "Lakshya Sen": PlayerProfile("Lakshya Sen", "IND", "R", "M"),
    "Prannoy H. S.": PlayerProfile("Prannoy H. S.", "IND", "R", "M"),
    "Sameer Verma": PlayerProfile("Sameer Verma", "IND", "R", "M"),
    "Pusarla V. Sindhu": PlayerProfile("Pusarla V. Sindhu", "IND", "R", "F"),
    "Saina Nehwal": PlayerProfile("Saina Nehwal", "IND", "R", "F"),
    "Aakarshi Kashyap": PlayerProfile("Aakarshi Kashyap", "IND", "R", "F"),
    # Hong Kong (HKG)
    "Ng Ka Long Angus": PlayerProfile("Ng Ka Long Angus", "HKG", "R", "M"),
    "Lee Cheuk Yiu": PlayerProfile("Lee Cheuk Yiu", "HKG", "R", "M"),
    # South Korea (KOR)
    "An Se Young": PlayerProfile("An Se Young", "KOR", "R", "F"),
    "Heo Kwang Hee": PlayerProfile("Heo Kwang Hee", "KOR", "R", "M"),
    # Spain (ESP)
    "Carolina Marin": PlayerProfile("Carolina Marin", "ESP", "L", "F"),
    # Singapore (SGP)
    "Loh Kean Yew": PlayerProfile("Loh Kean Yew", "SGP", "R", "M"),
    "Yeo Jia Min": PlayerProfile("Yeo Jia Min", "SGP", "R", "F"),
    # Canada (CAN)
    "Michelle Li": PlayerProfile("Michelle Li", "CAN", "R", "F"),
    "Brian Yang": PlayerProfile("Brian Yang", "CAN", "R", "M"),
    # Russia (RUS)
    "Evgeniya Kosetskaya": PlayerProfile("Evgeniya Kosetskaya", "RUS", "R", "F"),
    # Turkey (TUR)
    "Neslihan Yigit": PlayerProfile("Neslihan Yigit", "TUR", "R", "F"),
}

# Raw CoachAI / BWF spelling aliases mapping to canonical name keys
NAME_ALIAS_MAP: dict[str, str] = {
    # SEA aliases
    "ANTHONY SINISUKA GINTING": "Anthony Sinisuka Ginting",
    "Anthony Sinisuka GINTING": "Anthony Sinisuka Ginting",
    "Anthony_Sinisuka_Ginting": "Anthony Sinisuka Ginting",
    "Anthony Sinisuka Ginting ": "Anthony Sinisuka Ginting",
    "Jonatan CHRISTIE": "Jonatan Christie",
    "JONATAN CHRISTIE": "Jonatan Christie",
    "Jonatan_Christie": "Jonatan Christie",
    "Chico Aura DWI WARDOYO": "Chico Aura Dwi Wardoyo",
    "CHICO AURA DWI WARDOYO": "Chico Aura Dwi Wardoyo",
    "Chico_Aura_Dwi_Wardoyo": "Chico Aura Dwi Wardoyo",
    "Gregoria Mariska TUNJUNG": "Gregoria Mariska Tunjung",
    "GREGORIA MARISKA TUNJUNG": "Gregoria Mariska Tunjung",
    "Gregoria_Mariska_Tunjung": "Gregoria Mariska Tunjung",
    "LEE Zii Jia": "Lee Zii Jia",
    "Lee ZII JIA": "Lee Zii Jia",
    "LEE ZII JIA": "Lee Zii Jia",
    "Lee_Zii_Jia": "Lee Zii Jia",
    "LIEW Daren": "Liew Daren",
    "LIEW DAREN": "Liew Daren",
    "Liew_Daren": "Liew Daren",
    "Kunlavut VITIDSARN": "Kunlavut Vitidsarn",
    "KUNLAVUT VITIDSARN": "Kunlavut Vitidsarn",
    "Kunlavut_Vitidsarn": "Kunlavut Vitidsarn",
    "Ratchanok INTANON": "Ratchanok Intanon",
    "RATCHANOK INTANON": "Ratchanok Intanon",
    "Ratchanok_Intanon": "Ratchanok Intanon",
    "Busanan ONGBAMRUNGPHAN": "Busanan Ongbamrungphan",
    "BUSANAN ONGBAMRUNGPHAN": "Busanan Ongbamrungphan",
    "Busanan_Ongbamrungphan": "Busanan Ongbamrungphan",
    "Pornpawee CHOCHUWONG": "Pornpawee Chochuwong",
    "PORNPAWEE CHOCHUWONG": "Pornpawee Chochuwong",
    "Pornpawee_Chochuwong": "Pornpawee Chochuwong",
    "Supanida KATETHONG": "Supanida Katethong",
    "SUPANIDA KATETHONG": "Supanida Katethong",
    "Supanida_Katethong": "Supanida Katethong",

    # International aliases
    "Viktor AXELSEN": "Viktor Axelsen",
    "VIKTOR AXELSEN": "Viktor Axelsen",
    "Viktor_Axelsen": "Viktor Axelsen",
    "Anders ANTONSEN": "Anders Antonsen",
    "ANDERS ANTONSEN": "Anders Antonsen",
    "Anders_Antonsen": "Anders Antonsen",
    "Rasmus GEMKE": "Rasmus Gemke",
    "Hans-Kristian Solberg VITTINGHUS": "Hans-Kristian Solberg Vittinghus",
    "Hans-Kristian Vittinghus": "Hans-Kristian Solberg Vittinghus",
    "Mia BLICHFELDT": "Mia Blichfeldt",
    "Kento MOMOTA": "Kento Momota",
    "KENTO MOMOTA": "Kento Momota",
    "Kento_Momota": "Kento Momota",
    "Kodai NARAOKA": "Kodai Naraoka",
    "Kenta NISHIMOTO": "Kenta Nishimoto",
    "Akane YAMAGUCHI": "Akane Yamaguchi",
    "CHOU Tien Chen": "Chou Tien Chen",
    "CHOU TIEN CHEN": "Chou Tien Chen",
    "Chou_Tien_Chen": "Chou Tien Chen",
    "CHEN Long": "Chen Long",
    "CHEN LONG": "Chen Long",
    "Chen_Long": "Chen Long",
    "SHI Yuqi": "Shi Yuqi",
    "Shi_Yuqi": "Shi Yuqi",
    "LU Guang Zu": "Lu Guangzu",
    "Lu Guang Zu": "Lu Guangzu",
    "Lu_Guangzu": "Lu Guangzu",
    "LI Shi Feng": "Li Shi Feng",
    "ZHAO Jun Peng": "Zhao Junpeng",
    "Zhao Jun Peng": "Zhao Junpeng",
    "CHEN Yufei": "Chen Yufei",
    "Chen_Yufei": "Chen Yufei",
    "HE Bingjiao": "He Bingjiao",
    "He_Bingjiao": "He Bingjiao",
    "WANG Zhi Yi": "Wang Zhiyi",
    "Wang Zhi Yi": "Wang Zhiyi",
    "KIDAMBI Srikanth": "Kidambi Srikanth",
    "Lakshya SEN": "Lakshya Sen",
    "PRANNOY H. S.": "Prannoy H. S.",
    "Prannoy H.S.": "Prannoy H. S.",
    "Sameer VERMA": "Sameer Verma",
    "PUSARLA V. Sindhu": "Pusarla V. Sindhu",
    "Pusarla V Sindhu": "Pusarla V. Sindhu",
    "Pusarla_V._Sindhu": "Pusarla V. Sindhu",
    "Aakarshi KASHYAP": "Aakarshi Kashyap",
    "NG Ka Long Angus": "Ng Ka Long Angus",
    "LEE Cheuk Yiu": "Lee Cheuk Yiu",
    "An Se Young": "An Se Young",
    "AN Se Young": "An Se Young",
    "Carolina MARIN": "Carolina Marin",
    "Carolina_Marin": "Carolina Marin",
    "LOH Kean Yew": "Loh Kean Yew",
    "Michelle LI": "Michelle Li",
    "Evgeniya KOSETSKAYA": "Evgeniya Kosetskaya",
    "Neslihan YIGIT": "Neslihan Yigit",
}

# Precompute case-insensitive and sanitized lookup table
_NORMALIZED_LOOKUP: dict[str, str] = {}
for _k in MASTER_ROSTER:
    _NORMALIZED_LOOKUP[_k.lower()] = _k
    _NORMALIZED_LOOKUP[_k.lower().replace(" ", "_")] = _k
for _alias, _canonical in NAME_ALIAS_MAP.items():
    _NORMALIZED_LOOKUP[_alias.strip().lower()] = _canonical
    _NORMALIZED_LOOKUP[_alias.strip().lower().replace(" ", "_")] = _canonical


def lookup_player(raw_name: str) -> PlayerProfile:
    """Resolves raw player name variations to canonical PlayerProfile.

    Args:
        raw_name: Raw player string from CSV or user input.

    Returns:
        PlayerProfile with canonical name, country code, handedness, and gender.

    Raises:
        UnmappedPlayerError: If the player is not registered in the Master Roster.
    """
    if not raw_name or not isinstance(raw_name, str):
        raise UnmappedPlayerError(f"Invalid player name: {raw_name}")

    cleaned = raw_name.strip()
    if cleaned in MASTER_ROSTER:
        return MASTER_ROSTER[cleaned]

    if cleaned in NAME_ALIAS_MAP:
        return MASTER_ROSTER[NAME_ALIAS_MAP[cleaned]]

    # Case-insensitive / underscore-insensitive fallback
    norm_key = cleaned.lower()
    if norm_key in _NORMALIZED_LOOKUP:
        return MASTER_ROSTER[_NORMALIZED_LOOKUP[norm_key]]

    norm_underscore = norm_key.replace(" ", "_")
    if norm_underscore in _NORMALIZED_LOOKUP:
        return MASTER_ROSTER[_NORMALIZED_LOOKUP[norm_underscore]]

    norm_space = norm_key.replace("_", " ")
    if norm_space in _NORMALIZED_LOOKUP:
        return MASTER_ROSTER[_NORMALIZED_LOOKUP[norm_space]]

    raise UnmappedPlayerError(f"Player '{raw_name}' not recognized in Master Roster.")


def is_sea_player(player: Union[PlayerProfile, str]) -> bool:
    """Checks whether a player represents a Southeast Asian nation (INA, MAS, THA)."""
    if isinstance(player, str):
        try:
            profile = lookup_player(player)
        except UnmappedPlayerError:
            return False
    else:
        profile = player
    return profile.country_code in {"INA", "MAS", "THA"}


def get_sea_players() -> list[str]:
    """Returns a sorted list of canonical player names representing SEA nations."""
    return sorted([
        profile.canonical_name
        for profile in MASTER_ROSTER.values()
        if profile.country_code in {"INA", "MAS", "THA"}
    ])
