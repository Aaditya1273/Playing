'use client';

import { useState, useEffect } from 'react';
import { 
  useCurrentAccount, 
  useSignAndExecuteTransaction,
  useSuiClient,
  ConnectButton 
} from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';

// OneChain contract configuration - DEPLOYED ON TESTNET (WITH DRAW REFUND FIX)
// Can be overridden via environment variables
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID || '0x3f7ff6f0384084ab1a49bc074ad0490eb3a097fa6ad4733aa692a6b00a419fd1';
const GAME_OBJECT_ID = process.env.NEXT_PUBLIC_GAME_OBJECT_ID || '0x120204a3d498ec0aa13142d1418c5b52141570c414982fa8459a5286fcf60115';
const MODULE_NAME = process.env.NEXT_PUBLIC_MODULE_NAME || 'game';
const GAME_COST = parseInt(process.env.NEXT_PUBLIC_GAME_COST || '100000'); // 0.0001 OCT in MIST
const GAME_COST_OCT = GAME_COST / 1_000_000_000;
const WIN_AMOUNT_OCT = (GAME_COST * 2) / 1_000_000_000;

export default function Home() {
  const account = useCurrentAccount();
  const suiClient = useSuiClient();
  const { mutate: signAndExecute } = useSignAndExecuteTransaction();
  
  const [status, setStatus] = useState('Connect your wallet to start playing.');
  const [balance, setBalance] = useState('0');
  const [contractBalance, setContractBalance] = useState('0');
  const [isLoading, setIsLoading] = useState(false);
  const [gameStats, setGameStats] = useState({ wins: 0, losses: 0, draws: 0, totalGames: 0 });
  const [lastResult, setLastResult] = useState(null);
  const [showResult, setShowResult] = useState(false);

  const refreshBalance = async () => {
    if (!account) return;
    try {
      const balance = await suiClient.getBalance({
        owner: account.address,
        coinType: '0x2::oct::OCT', // OneChain native token
      });
      setBalance((Number(balance.totalBalance) / 1_000_000_000).toFixed(4));
    } catch (err) {
      console.error('Error fetching balance:', err);
    }
  };

  const refreshContractBalance = async () => {
    try {
      const gameObject = await suiClient.getObject({
        id: GAME_OBJECT_ID,
        options: { showContent: true }
      });
      
      if (gameObject.data?.content?.fields) {
        const balanceValue = gameObject.data.content.fields.balance || '0';
        setContractBalance((Number(balanceValue) / 1_000_000_000).toFixed(4));
      }
    } catch (err) {
      console.error('Error fetching contract balance:', err);
    }
  };

  // Refresh balance when account changes
  useEffect(() => {
    if (account) {
      refreshBalance();
      refreshContractBalance();
      setStatus('🎮 Ready to play! Choose your move below.');
    } else {
      setStatus('👋 Connect your wallet to start playing!');
      setBalance('0');
    }
  }, [account]);

  const play = async (move) => {
    if (!account) {
      setStatus('❌ Please connect your wallet first!');
      return;
    }

    setIsLoading(true);
    setShowResult(false);
    setStatus('🎲 Playing your move...');

    const moves = ['Rock 🪨', 'Paper 📄', 'Scissors ✂️'];
    const moveNames = ['Rock', 'Paper', 'Scissors'];

    try {
      const tx = new Transaction();
      
      // Split coins for payment
      const [coin] = tx.splitCoins(tx.gas, [GAME_COST]);
      
      // Call the play function on OneChain
      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::play`,
        arguments: [
          tx.object(GAME_OBJECT_ID), // shared Game object
          tx.pure.u8(move), // player move (0=Rock, 1=Paper, 2=Scissors)
          coin, // payment coin
        ],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: async (result) => {
            console.log('Transaction successful:', result);
            
            const txDigest = result.digest;
            console.log('Transaction Digest:', txDigest);
            
            // Show immediate feedback
            setStatus('⏳ Checking game result...');
            setIsLoading(false);
            
            // Try multiple times to fetch transaction details (with retries)
            let attempts = 0;
            const maxAttempts = 5;
            const retryDelay = 1500;
            
            const fetchResult = async () => {
              attempts++;
              try {
                const txDetails = await suiClient.getTransactionBlock({
                  digest: txDigest,
                  options: {
                    showEvents: true,
                    showEffects: true,
                    showInput: true,
                  },
                });
                
                console.log('Transaction details (attempt ' + attempts + '):', txDetails);
                const events = txDetails.events || [];
                console.log('Events found:', events);
                
                const gameEvent = events.find(e => e.type && e.type.includes('GamePlayed'));
                console.log('Game event:', gameEvent);
                
                if (gameEvent && gameEvent.parsedJson) {
                  const { player_move, bot_move, result: gameResult } = gameEvent.parsedJson;
                  console.log('Parsed game result:', { player_move, bot_move, gameResult });
                  
                  // Update game stats
                  const newStats = { ...gameStats };
                  newStats.totalGames += 1;
                  if (gameResult === 0) newStats.wins += 1;
                  else if (gameResult === 1) newStats.losses += 1;
                  else newStats.draws += 1;
                  setGameStats(newStats);

                  // Create result object
                  const resultData = {
                    playerMove: moves[player_move],
                    botMove: moves[bot_move],
                    result: gameResult,
                    playerMoveName: moveNames[player_move],
                    botMoveName: moveNames[bot_move],
                    txDigest: txDigest,
                  };
                  setLastResult(resultData);
                  setShowResult(true);

                  // Set status based on result
                  if (gameResult === 0) {
                    setStatus(`🎉 YOU WON! Received ${WIN_AMOUNT_OCT} OCT (profit: +${GAME_COST_OCT} OCT)`);
                  } else if (gameResult === 1) {
                    setStatus(`😢 You lost ${GAME_COST_OCT} OCT. ${moves[bot_move]} beats ${moves[player_move]}.`);
                  } else {
                    setStatus(`🤝 Draw! Refunded ${GAME_COST_OCT} OCT. Both played ${moves[player_move]}.`);
                  }
                  
                  await refreshBalance();
                  await refreshContractBalance();
                  return true; // Success
                } else if (attempts < maxAttempts) {
                  // Retry
                  console.log('No events found, retrying in ' + retryDelay + 'ms...');
                  setStatus(`⏳ Fetching result (attempt ${attempts}/${maxAttempts})...`);
                  setTimeout(fetchResult, retryDelay);
                  return false;
                } else {
                  // Max attempts reached, show fallback
                  console.warn('Max attempts reached, showing fallback');
                  setStatus(`✅ Game played! Check OneScan for result.`);
                  setLastResult({
                    playerMove: moves[move],
                    botMove: '❓',
                    result: null,
                    txDigest: txDigest,
                  });
                  setShowResult(true);
                  await refreshBalance();
                  await refreshContractBalance();
                  return false;
                }
              } catch (err) {
                console.error('Error fetching transaction details (attempt ' + attempts + '):', err);
                
                if (attempts < maxAttempts) {
                  // Retry on error
                  console.log('Retrying in ' + retryDelay + 'ms...');
                  setStatus(`⏳ Fetching result (attempt ${attempts}/${maxAttempts})...`);
                  setTimeout(fetchResult, retryDelay);
                  return false;
                } else {
                  // Max attempts reached, show fallback
                  console.error('Max attempts reached after error');
                  setStatus(`✅ Game played! Check OneScan for result.`);
                  setLastResult({
                    playerMove: moves[move],
                    botMove: '❓',
                    result: null,
                    txDigest: txDigest,
                  });
                  setShowResult(true);
                  await refreshBalance();
                  await refreshContractBalance();
                  return false;
                }
              }
            };
            
            // Start fetching with delay
            setTimeout(fetchResult, 1000);
          },
          onError: (error) => {
            console.error('Transaction failed:', error);
            console.error('Error details:', JSON.stringify(error, null, 2));
            const errorMsg = error?.message || error?.toString() || 'Unknown error';
            setStatus(`❌ Play failed: ${errorMsg}`);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      console.error('Error:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      const errorMsg = err?.message || err?.toString() || 'Unknown error';
      setStatus(`❌ Transaction error: ${errorMsg}`);
      setIsLoading(false);
    }
  };

  const withdraw = async () => {
    if (!account) {
      setStatus('❌ Please connect your wallet first!');
      return;
    }

    const maxWithdraw = parseFloat(contractBalance);
    if (maxWithdraw <= 0) {
      setStatus('❌ No funds available to withdraw');
      return;
    }

    const withdrawAmount = prompt(`Enter amount to withdraw (Available: ${contractBalance} OCT):`);
    if (!withdrawAmount || isNaN(withdrawAmount)) {
      setStatus('❌ Invalid amount');
      return;
    }

    const amount = parseFloat(withdrawAmount);
    if (amount <= 0 || amount > maxWithdraw) {
      setStatus(`❌ Amount must be between 0 and ${contractBalance} OCT`);
      return;
    }

    setIsLoading(true);
    setStatus('💰 Processing withdrawal...');

    try {
      const tx = new Transaction();
      
      const amountInMist = Math.floor(amount * 1_000_000_000);
      
      tx.moveCall({
        target: `${PACKAGE_ID}::${MODULE_NAME}::withdraw`,
        arguments: [
          tx.object(GAME_OBJECT_ID), // shared Game object
          tx.pure.u64(amountInMist), // amount to withdraw in MIST
        ],
      });

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: async () => {
            setStatus(`💰 Successfully withdrew ${withdrawAmount} OCT!`);
            await refreshBalance();
            await refreshContractBalance();
            setIsLoading(false);
          },
          onError: (error) => {
            console.error('Withdrawal failed:', error);
            console.error('Error details:', JSON.stringify(error, null, 2));
            const errorMsg = error?.message || error?.toString() || 'Only contract owner can withdraw';
            setStatus(`❌ Withdrawal failed: ${errorMsg}`);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      console.error('Error:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      const errorMsg = err?.message || err?.toString() || 'Unknown error';
      setStatus(`❌ Withdrawal error: ${errorMsg}`);
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-blue-200 px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-indigo-700 mb-2">
          🎮 Rock Paper Scissors
        </h1>
        <p className="text-center text-sm text-gray-500 mb-6">
          Powered by OneChain
        </p>

        {!account ? (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-700 mb-3">
                🎯 <strong>How to Play:</strong>
              </p>
              <ul className="text-xs text-gray-600 space-y-1 text-left">
                <li>💰 Each game costs <strong>{GAME_COST_OCT} OCT</strong></li>
                <li>🎉 <strong>WIN:</strong> Get {WIN_AMOUNT_OCT} OCT (profit: {GAME_COST_OCT} OCT)</li>
                <li>🤝 <strong>DRAW:</strong> Get your {GAME_COST_OCT} OCT back</li>
                <li>😢 <strong>LOSE:</strong> Lose {GAME_COST_OCT} OCT</li>
              </ul>
            </div>
            <div className="flex justify-center">
              <ConnectButton className="w-full" />
            </div>
          </div>
        ) : (
          <>
            {/* Balance Info */}
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-600">Your Balance</p>
                  <p className="text-lg font-bold text-indigo-700">💰 {balance} OCT</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Game Wallet</p>
                  <p className="text-lg font-bold text-green-700">🏆 {contractBalance} OCT</p>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  Connected: {account.address.slice(0, 8)}...{account.address.slice(-6)}
                </p>
              </div>
            </div>

            {/* Game Stats */}
            {gameStats.totalGames > 0 && (
              <div className="bg-gray-50 rounded-lg p-3 mb-4">
                <p className="text-xs font-semibold text-gray-700 mb-2">📊 Your Stats</p>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p className="text-xs text-gray-600">Games</p>
                    <p className="text-sm font-bold">{gameStats.totalGames}</p>
                  </div>
                  <div>
                    <p className="text-xs text-green-600">Wins</p>
                    <p className="text-sm font-bold text-green-700">{gameStats.wins}</p>
                  </div>
                  <div>
                    <p className="text-xs text-red-600">Losses</p>
                    <p className="text-sm font-bold text-red-700">{gameStats.losses}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Draws</p>
                    <p className="text-sm font-bold">{gameStats.draws}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Last Result */}
            {showResult && lastResult && (
              <div className={`rounded-lg p-5 mb-4 shadow-lg ${
                lastResult.result === 0 ? 'bg-green-100 border-3 border-green-400' :
                lastResult.result === 1 ? 'bg-red-100 border-3 border-red-400' :
                lastResult.result === 2 ? 'bg-yellow-100 border-3 border-yellow-400' :
                'bg-blue-100 border-3 border-blue-400'
              }`}>
                <p className={`text-center text-xl font-bold mb-3 ${
                  lastResult.result === 0 ? 'text-green-800' :
                  lastResult.result === 1 ? 'text-red-800' :
                  lastResult.result === 2 ? 'text-yellow-800' :
                  'text-blue-800'
                }`}>
                  {lastResult.result === 0 ? '🎉 YOU WON!' :
                   lastResult.result === 1 ? '😢 YOU LOST' :
                   lastResult.result === 2 ? '🤝 DRAW' :
                   '🎲 GAME PLAYED'}
                </p>
                <div className="flex justify-around items-center mb-4 bg-white rounded-lg p-4">
                  <div className="text-center">
                    <p className="text-5xl mb-2">{lastResult.playerMove}</p>
                    <p className="text-sm font-bold text-gray-800">You</p>
                  </div>
                  <div className="text-3xl font-bold text-gray-600">VS</div>
                  <div className="text-center">
                    <p className="text-5xl mb-2">{lastResult.botMove}</p>
                    <p className="text-sm font-bold text-gray-800">Bot</p>
                  </div>
                </div>
                {lastResult.result === 0 && (
                  <p className="text-center text-sm text-green-900 font-bold mb-2 bg-green-200 py-2 rounded">
                    � ReceiveAd {WIN_AMOUNT_OCT} OCT (Profit: +{GAME_COST_OCT} OCT)
                  </p>
                )}
                {lastResult.result === 1 && (
                  <p className="text-center text-sm text-red-900 font-bold mb-2 bg-red-200 py-2 rounded">
                    😢 Lost {GAME_COST_OCT} OCT
                  </p>
                )}
                {lastResult.result === 2 && (
                  <p className="text-center text-sm text-yellow-900 font-bold mb-2 bg-yellow-200 py-2 rounded">
                    🤝 Refunded {GAME_COST_OCT} OCT (No profit/loss)
                  </p>
                )}
                {lastResult.result === null && (
                  <p className="text-center text-sm text-blue-900 font-bold mb-2 bg-blue-200 py-2 rounded">
                    Check the transaction on OneScan for full details
                  </p>
                )}
                {lastResult.txDigest && (
                  <a
                    href={`https://onescan.cc/testnet/transactionBlocksDetail?digest=${lastResult.txDigest}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-sm text-blue-700 hover:text-blue-900 font-semibold underline mt-3 bg-white py-2 rounded"
                  >
                    🔗 View on OneScan: {lastResult.txDigest.slice(0, 8)}...{lastResult.txDigest.slice(-6)}
                  </a>
                )}
              </div>
            )}

            {/* Game Info */}
            <div className="bg-blue-50 rounded-lg p-3 mb-4">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <p className="text-gray-600">Bet</p>
                  <p className="font-bold text-blue-700">💎 {GAME_COST_OCT}</p>
                </div>
                <div>
                  <p className="text-gray-600">Win</p>
                  <p className="font-bold text-green-700">🎉 {WIN_AMOUNT_OCT}</p>
                </div>
                <div>
                  <p className="text-gray-600">Draw</p>
                  <p className="font-bold text-yellow-700">🤝 {GAME_COST_OCT}</p>
                </div>
              </div>
            </div>

            {/* Game Buttons */}
            <div className="flex justify-between gap-2 mb-4">
              <button
                onClick={() => play(0)}
                disabled={isLoading}
                className="flex-1 py-4 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                <div className="text-2xl mb-1">🪨</div>
                <div className="text-xs">Rock</div>
              </button>
              <button
                onClick={() => play(1)}
                disabled={isLoading}
                className="flex-1 py-4 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                <div className="text-2xl mb-1">📄</div>
                <div className="text-xs">Paper</div>
              </button>
              <button
                onClick={() => play(2)}
                disabled={isLoading}
                className="flex-1 py-4 bg-pink-500 hover:bg-pink-600 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
              >
                <div className="text-2xl mb-1">✂️</div>
                <div className="text-xs">Scissors</div>
              </button>
            </div>

            {/* Withdraw Button */}
            <button
              onClick={withdraw}
              disabled={isLoading || parseFloat(contractBalance) <= 0}
              className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed mb-3 shadow-md"
            >
              💸 Withdraw from Prize Pool
            </button>

            {/* Wallet Button */}
            <div className="flex justify-center">
              <ConnectButton className="w-full" />
            </div>
          </>
        )}

        {/* Status Message */}
        <div className={`mt-4 text-center font-medium p-3 rounded-lg ${
          status.includes('WON') ? 'bg-green-100 text-green-800' :
          status.includes('lost') ? 'bg-red-100 text-red-800' :
          status.includes('draw') ? 'bg-yellow-100 text-yellow-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {status}
        </div>
      </div>
    </main>
  );
}
