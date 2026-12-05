const test_data = [
  {
    name: "Basic vowels",
    input: "ಅ ಆ ಇ ಈ ಉ ಊ ಋ",
    expected: {
      tulusri: "അ ആ ഇ ഈ ഉ ഊ ഋ",
      baravu: "XAA XAa XAi XAI XAu XAU XAR"
    }
  },
  {
    name: "Dependent vowel signs - ke, ka, koo",
    input: "ಕೆ ಕೇ ಕೋ ಕು ಕೂ",
    expected: {
      tulusri: "കെ കേ കോ കു കൂ",
      baravu: "ek Ek Fka ku kU"
    }
  },
  {
    name: "Cluster + vowel reordering",
    input: "ಕ್ಲೆ",
    expected: {
      tulusri: "ക്ലെ",
      baravu: "ekAl"
    }
  },
  {
    name: "Consonant conjunct - kta",
    input: "ಕ್ತ",
    expected: {
      tulusri: "ക്ത",
      baravu: "kAt"
    }
  },
  {
    name: "Simple word - namaskāra",
    input: "ನಮಸ್ಕಾರ",
    expected: {
      tulusri: "നമസ്കാര",
      baravu: "nmsAkar"
    }
  },
  {
    name: "Multi-cluster word",
    input: "ಸ್ಪಷ್ಟ",
    expected: {
      tulusri: "സ്പഷ്ട",
      baravu: "sApxAq"
    }
  },
  {
    name: "Word with anusvara",
    input: "ಸಂಸ್ಕೃತ",
    expected: {
      tulusri: "സംസ്കൃത",
      baravu: "sMsAkRt"
    }
  },
  {
    name: "Word with visarga",
    input: "ದುಃಖ",
    expected: {
      tulusri: "ദുഃഖ",
      baravu: "duHK"
    }
  },
  {
    name: "Arka rule - ರ್ + ಕ",
    input: "ರ್ಕ",
    expected: {
      tulusri: "ർക",
      baravu: "kf"
    }
  },
  {
    name: "Vowel split inside cluster - ಕೊ, ಕೋ",
    input: "ಕೊ ಕೋ",
    expected: {
      tulusri: "കൊ കോ",
      baravu: "eka Fka"
    }
  },
  {
    name: "Special case - ಅ + ೈ (ai)",
    input: "ಐ ಕೖ ಗಾಯ್",
    expected: {
      tulusri: "ഐ കೖ ഗായ്",
      baravu: "eeA eek gayA"
    }
  },
  {
    name: "Complex cluster + vowel sign",
    input: "ಶ್ರೇಯ",
    expected: {
      tulusri: "ശ്രേയ",
      baravu: "ESAry"
    }
  },
  {
    name: "Handling ಶ್ರೀ",
    input: "ಶ್ರೀ",
    expected: {
      tulusri: "ശ്രീ",
      baravu: "SArXI"
    }
  },
  {
    name: "Handling Arkaೀ",
    input: "ಪರ್ರೆ",
    expected: {
      tulusri: "പർരെ",
      baravu: "perAr"
    }
  },
  {
    name: "Independent au",
    input: "ಔ",
    expected: {
      tulusri: "ഔ",
      baravu: "AY"
    }
  },
  {
    name: "Dependent au sign - gau, kau",
    input: "ಗೌ ಕೌ",
    expected: {
      tulusri: "ഗൌ കൌ",
      baravu: "EgY EkY"
    }
  },
  {
    name: "Au sign on conjuncts - ksha, gra, repha ka",
    input: "ಕ್ಷೌ ಗ್ರೌ ರ್ಕೌ",
    expected: {
      tulusri: "ക്ഷൌ ഗ്രൌ ർകൌ",
      baravu: "EkAxY EgArY EkfY"
    }
  },
  {
    name: "Au sign with anusvara",
    input: "ಗೌಂ",
    expected: {
      tulusri: "ഗൌം",
      baravu: "EgYM"
    }
  },
  {
    name: "Word with independent au - aushadha",
    input: "ಔಷಧ",
    expected: {
      tulusri: "ഔഷധ",
      baravu: "AYxD"
    }
  },
  {
    name: "Bare au sign",
    input: "ೌ",
    expected: {
      tulusri: "ൌ",
      baravu: "Y"
    }
  }
];
