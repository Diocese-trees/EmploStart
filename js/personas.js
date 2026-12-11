/* The five audiences EmploStart is built for. One source of truth for labels,
   tone and the one-line tip that the survey, coach and 30-day challenge reuse. */
(function () {
    'use strict';

    var PERSONAS = [
        {
            key: 'stuck_employee',
            label: 'Stuck or underpaid employee',
            short: 'Stuck at work',
            tone: 'Empathy plus self-reflection. Calm, practical and direct.',
            tip: 'You already have proof. Organise what you built, benchmark fair local ranges, and test one move before you resign.',
            firstStep: 'Write a 300-word reality check or run your CV through the Profile Dashboard.'
        },
        {
            key: 'student',
            label: 'Student or fresh graduate',
            short: 'Student / grad',
            tone: 'Self-belief over job-title anxiety. Concrete everyday evidence.',
            tip: 'You do not need a grand job title to prove your worth. Projects, coursework and messy systems you organised count.',
            firstStep: 'List three things you built or fixed, however small.'
        },
        {
            key: 'founder',
            label: 'Startup founder or solo builder',
            short: 'Founder / builder',
            tone: 'Commercial and evidence-led. Zero vanity metrics.',
            tip: 'Anchor your profile or venture around one real customer problem rather than a wall of hype.',
            firstStep: 'Write the problem you solve in one clear sentence a stranger would repeat.'
        },
        {
            key: 'women_career',
            label: 'Returning after a break or advancing',
            short: 'Returning / advancing',
            tone: 'Warm, confident and practical about gaps and flexible hours.',
            tip: 'A career break is a timeline fact, not a flaw. Frame what you managed, organised or practised alongside it.',
            firstStep: 'Add one recent project or skill proof item in your Profile Dashboard.'
        },
        {
            key: 'beginner_ai_brand',
            label: 'New to AI, LinkedIn and branding',
            short: 'New to AI',
            tone: 'Plain everyday English, one clear action at a time.',
            tip: 'AI is a thinking partner, not a miracle wand. Load a guided prompt, paste your own facts, and remove anything that reads like a robot.',
            firstStep: 'Try guided prompt P04 with your own honest details.'
        }
    ];

    var BY_KEY = {};
    PERSONAS.forEach(function (persona) { BY_KEY[persona.key] = persona; });

    window.EmploStartPersonas = {
        list: PERSONAS,
        keys: PERSONAS.map(function (persona) { return persona.key; }),
        get: function (key) { return BY_KEY[key] || null; },
        label: function (key) { return BY_KEY[key] ? BY_KEY[key].label : ''; }
    };
})();
