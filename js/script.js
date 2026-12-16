(() => {

    'use strict';

    const KEY = 'gottaScalpEmAllSave';

    const PRICE = 10;
    const MAX_PACKS = 5;
    const MAX_COINS = 100;


    // POKEMON CARD COLLECTION

    const cards = [

        [1, 'Bulbasaur', 1, 'Grass', 'Common'],
        [2, 'Ivysaur', 2, 'Grass', 'Common'],
        [4, 'Charmander', 4, 'Fire', 'Common'],
        [5, 'Charmeleon', 5, 'Fire', 'Common'],
        [7, 'Squirtle', 7, 'Water', 'Common'],
        [8, 'Wartortle', 8, 'Water', 'Common'],
        [17, 'Pidgeotto', 17, 'Flying', 'Common'],
        [25, 'Pikachu', 25, 'Electric', 'Common'],
        [37, 'Vulpix', 37, 'Fire', 'Common'],
        [39, 'Jigglypuff', 39, 'Fairy', 'Common'],
        [133, 'Eevee', 133, 'Normal', 'Common'],

        [143, 'Snorlax', 143, 'Normal', 'Rare'],
        [149, 'Dragonite', 149, 'Dragon', 'Rare'],
        [150, 'Mewtwo', 150, 'Psychic', 'Rare'],
        [151, 'Mew', 151, 'Psychic', 'Rare'],
        [249, 'Lugia', 249, 'Psychic', 'Rare']

    ].map(([id, name, number, type, rarity]) => ({

        id,
        name,
        number,
        type,
        rarity,

        image: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`

    }));


    // GAME STATE

    const $ = selector => document.querySelector(selector);

    const state = {
        balance: 0,
        packs: 0,
        inventory: []
    };

    const feedback = $('#feedback');


    // DISPLAY FEEDBACK

    function message(text, type = '') {

        feedback.textContent = text;

        feedback.className = `feedback ${type}`.trim();

    }


    // SAVE GAME

    function save() {

        try {

            localStorage.setItem(KEY, JSON.stringify(state));

        } catch (error) {

            message(
                'Browser storage is unavailable. Your progress may not be saved after closing the page.',
                'error'
            );

        }

    }


    // LOAD SAVED GAME

    function load() {

        try {

            const data = JSON.parse(
                localStorage.getItem(KEY) || 'null'
            );

            if (
                data &&
                Number.isFinite(data.balance) &&
                Number.isInteger(data.packs) &&
                Array.isArray(data.inventory)
            ) {

                state.balance = Math.max(
                    0,
                    Math.min(MAX_COINS, data.balance)
                );

                state.packs = Math.max(
                    0,
                    Math.min(MAX_PACKS, data.packs)
                );

                state.inventory = data.inventory.filter(card =>
                    cards.some(existing => existing.id === card.id)
                );

            }

        } catch (error) {

            try {
                localStorage.removeItem(KEY);
            } catch (_) {}

        }

    }


    // CREATE POKEMON CARD HTML

    function cardMarkup(card) {

        return `

            <article class="pokemon-card ${card.rarity === 'Rare' ? 'rare' : ''}">

                <span class="badge">
                    ${card.rarity === 'Rare' ? '★ RARE' : '● COMMON'}
                </span>

                <div class="card-art">

                    <img
                        src="${card.image}"
                        alt="${card.name}"
                        loading="lazy"
                        onerror="this.remove(); this.parentElement.textContent='✨';"
                    >

                </div>

                <div class="card-info">

                    <small>
                        ${card.type.toUpperCase()} · #${String(card.number).padStart(3, '0')}
                    </small>

                    <h3>${card.name}</h3>

                </div>

            </article>

        `;

    }


    // UPDATE WEBSITE

    function render() {

        $('#balance').textContent = state.balance;

        $('#pack-count').textContent = state.packs;

        $('#collection-count').textContent = state.inventory.length;

        $('#nav-count').textContent = state.inventory.length;


        // UPDATE PROGRESS BAR

        $('#progress-fill').style.width =
            `${state.balance / MAX_COINS * 100}%`;

        $('#progress-label').textContent =
            `${state.balance} / ${MAX_COINS} coins`;


        // UPDATE COLLECTION

        $('#inventory').innerHTML = state.inventory.length

            ? state.inventory.map(cardMarkup).join('')

            : `

                <div class="empty">

                    Your collection is waiting!

                    <br>

                    <small>
                        Open your first pack to see your cards here.
                    </small>

                </div>

            `;

    }


    // BUTTON 1: EARN COINS

    $('#earn-button').addEventListener('click', () => {

        if (state.balance >= MAX_COINS) {

            return message(
                'Your wallet is full! You have reached 100 coins.',
                'error'
            );

        }

        state.balance++;

        save();

        render();

        message(
            'Nice! You earned 1 coin.',
            'success'
        );

    });


    // BUTTON 2: BUY MYSTERY PACK

    $('#buy-button').addEventListener('click', () => {

        if (state.balance < PRICE) {

            return message(
                `You need ${PRICE - state.balance} more coins to buy a pack.`,
                'error'
            );

        }

        if (state.packs >= MAX_PACKS) {

            return message(
                'Your pack shelf is full. Open a pack first.',
                'error'
            );

        }

        state.balance -= PRICE;

        state.packs++;

        save();

        render();

        message(
            'Pack purchased! It is ready to open.',
            'success'
        );

    });


    // BUTTON 3: OPEN MYSTERY PACK

    $('#open-button').addEventListener('click', () => {

        if (!state.packs) {

            return message(
                'You do not have a pack yet. Earn coins and buy one first.',
                'error'
            );

        }


        // PICK RANDOM CARD BY RARITY

        const pick = rarity => {

            const pool = cards.filter(
                card => card.rarity === rarity
            );

            return {
                ...pool[Math.floor(Math.random() * pool.length)]
            };

        };


        // EACH PACK CONTAINS FOUR CARDS

        const found = [

            pick('Common'),
            pick('Common'),
            pick('Common'),
            pick('Rare')

        ];


        state.packs--;

        state.inventory.push(...found);


        save();

        render();


        // SHOW NEW CARDS

        $('#reveal-cards').innerHTML =
            found.map(cardMarkup).join('');

        $('#reveal-section').hidden = false;

        $('#reveal-section').scrollIntoView({
            behavior: 'smooth'
        });


        message(
            'Pack opened! You found 3 common cards and 1 rare card.',
            'success'
        );

    });


    // BUTTON 4: RESET GAME

    $('#reset-button').addEventListener('click', () => {

        const confirmed = confirm(
            'Reset your coins, unopened packs and collected cards?'
        );

        if (!confirmed) {
            return;
        }

        state.balance = 0;

        state.packs = 0;

        state.inventory = [];


        try {

            localStorage.removeItem(KEY);

        } catch (error) {}


        $('#reveal-section').hidden = true;

        $('#reveal-cards').innerHTML = '';

        render();


        message(
            'Your game has been reset. Start collecting again!',
            'success'
        );

    });


    // START GAME

    load();

    render();

})();