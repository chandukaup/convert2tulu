// Single-textarea path: a Kannada vowel sign arriving after Baravu ASCII.
const TestRunner = {
    stats: { passed: 0, failed: 0 },

    assert(condition, testName, message) {
        if (condition) {
            console.log(`✅ ${testName}: PASSED`);
            this.stats.passed++;
        } else {
            console.log(`❌ ${testName}: FAILED - ${message}`);
            this.stats.failed++;
        }
    },

    printSummary() {
        console.log('\n' + '='.repeat(50));
        console.log(`Results: ${this.stats.passed} passed, ${this.stats.failed} failed`);
        console.log('='.repeat(50));
    }
};

function testApplyVowelFix() {
    console.log('\n🧪 Testing applyVowelFix...\n');

    const cases = [
        ['gೌ', 'EgY', 'ga + au sign'],
        ['kೌ', 'EkY', 'ka + au sign'],
        ['kAxೌ', 'EkAxY', 'ksha + au sign'],
        ['gArೌ', 'EgArY', 'gra + au sign'],
        ['kfೌ', 'EkfY', 'repha ka + au sign'],
        ['gೌಂ', 'EgYಂ', 'au sign leaves a following anusvara in place'],
        ['kೊ', 'eka', 'o sign keeps the a suffix'],
        ['kೋ', 'Fka', 'oo sign keeps the a suffix'],
        ['kAxೊ', 'ekAxa', 'ksha + o sign'],
        ['kೆ', 'ek', 'e sign has no suffix'],
        ['kೇ', 'Ek', 'ee sign has no suffix'],
        ['kೈ', 'eek', 'ai sign has no suffix'],
        ['ೌ', 'ೌ', 'bare au sign is not attached to a cluster']
    ];

    cases.forEach(([input, expected, name]) => {
        const actual = applyVowelFix(input);
        TestRunner.assert(
            actual === expected,
            name,
            `"${input}" → "${actual}", expected "${expected}"`
        );
    });
}

function runAllTests() {
    testApplyVowelFix();
    TestRunner.printSummary();
}
