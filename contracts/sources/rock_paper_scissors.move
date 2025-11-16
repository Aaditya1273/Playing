module rock_paper_scissors::game {
    use one::object::{Self, UID};
    use one::transfer;
    use one::tx_context::{Self, TxContext};
    use one::coin::{Self, Coin};
    use one::oct::OCT;
    use one::balance::{Self, Balance};
    use one::event;

    // Error codes
    const EInsufficientPayment: u64 = 0;
    const EInvalidMove: u64 = 1;
    const EInsufficientBalance: u64 = 2;
    const ENotOwner: u64 = 3;

    // Game constants
    const GAME_COST: u64 = 100000; // 0.0001 OCT (1 OCT = 1,000,000,000 MIST)
    const ROCK: u8 = 0;
    const PAPER: u8 = 1;
    const SCISSORS: u8 = 2;
    const WIN: u8 = 0;
    const LOSE: u8 = 1;
    const DRAW: u8 = 2;

    // Game state object (shared)
    public struct Game has key {
        id: UID,
        balance: Balance<OCT>,
        total_games: u64,
        owner: address,
    }

    // Events
    public struct GamePlayed has copy, drop {
        player: address,
        player_move: u8,
        bot_move: u8,
        result: u8,
        amount: u64,
    }

    public struct GameCreated has copy, drop {
        game_id: address,
        owner: address,
    }

    // Initialize the game contract
    fun init(ctx: &mut TxContext) {
        let owner = tx_context::sender(ctx);
        let game = Game {
            id: object::new(ctx),
            balance: balance::zero(),
            total_games: 0,
            owner,
        };

        let game_id = object::uid_to_address(&game.id);
        
        event::emit(GameCreated {
            game_id,
            owner,
        });

        transfer::share_object(game);
    }

    // Play a game - simplified without random module
    public entry fun play(
        game: &mut Game,
        player_move: u8,
        payment: Coin<OCT>,
        ctx: &mut TxContext
    ) {
        // Validate move
        assert!(player_move <= SCISSORS, EInvalidMove);

        // Validate payment
        let payment_value = coin::value(&payment);
        assert!(payment_value >= GAME_COST, EInsufficientPayment);

        // Add payment to game balance
        let payment_balance = coin::into_balance(payment);
        balance::join(&mut game.balance, payment_balance);

        // Generate pseudo-random bot move using tx digest and timestamp
        let player_addr = tx_context::sender(ctx);
        let bot_move = generate_bot_move(game.total_games, ctx);

        // Determine winner
        let result = determine_winner(player_move, bot_move);

        // Update game stats
        game.total_games = game.total_games + 1;

        // Handle winnings
        if (result == WIN) {
            // Player wins - pay out double (original bet + winnings)
            let payout = balance::split(&mut game.balance, GAME_COST * 2);
            let payout_coin = coin::from_balance(payout, ctx);
            transfer::public_transfer(payout_coin, player_addr);
        } else if (result == DRAW) {
            // Draw - refund the bet
            let refund = balance::split(&mut game.balance, GAME_COST);
            let refund_coin = coin::from_balance(refund, ctx);
            transfer::public_transfer(refund_coin, player_addr);
        };
        // If LOSE, payment stays in contract balance

        // Emit event
        event::emit(GamePlayed {
            player: player_addr,
            player_move,
            bot_move,
            result,
            amount: GAME_COST,
        });
    }

    // Withdraw function for contract owner
    public entry fun withdraw(
        game: &mut Game,
        amount: u64,
        ctx: &mut TxContext
    ) {
        let sender = tx_context::sender(ctx);
        assert!(sender == game.owner, ENotOwner);
        
        let available = balance::value(&game.balance);
        assert!(amount <= available, EInsufficientBalance);

        let withdrawn = balance::split(&mut game.balance, amount);
        let coin = coin::from_balance(withdrawn, ctx);
        transfer::public_transfer(coin, sender);
    }

    // Generate pseudo-random bot move
    fun generate_bot_move(seed: u64, ctx: &TxContext): u8 {
        let epoch = tx_context::epoch(ctx);
        let random_value = (seed + epoch) % 3;
        (random_value as u8)
    }

    // Helper function to determine winner
    fun determine_winner(player_move: u8, bot_move: u8): u8 {
        if (player_move == bot_move) {
            DRAW
        } else if (
            (player_move == ROCK && bot_move == SCISSORS) ||
            (player_move == PAPER && bot_move == ROCK) ||
            (player_move == SCISSORS && bot_move == PAPER)
        ) {
            WIN
        } else {
            LOSE
        }
    }

    // View functions
    public fun get_balance(game: &Game): u64 {
        balance::value(&game.balance)
    }

    public fun get_total_games(game: &Game): u64 {
        game.total_games
    }

    public fun get_owner(game: &Game): address {
        game.owner
    }

    // Test functions
    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init(ctx);
    }

    #[test]
    fun test_determine_winner() {
        // Rock beats Scissors
        assert!(determine_winner(ROCK, SCISSORS) == WIN, 0);
        // Paper beats Rock
        assert!(determine_winner(PAPER, ROCK) == WIN, 1);
        // Scissors beats Paper
        assert!(determine_winner(SCISSORS, PAPER) == WIN, 2);
        // Draw
        assert!(determine_winner(ROCK, ROCK) == DRAW, 3);
        // Lose
        assert!(determine_winner(ROCK, PAPER) == LOSE, 4);
    }
}
