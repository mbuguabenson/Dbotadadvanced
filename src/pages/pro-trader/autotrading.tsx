import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import { TProBotLogic } from '@/stores/pro-trader-store';
import MarketOverview from './components/market-overview';
import './autotrading.scss';

const Autotrading = observer(() => {
    const { pro_trader } = useStore();
    const { bots, session_profit, markets, calculateProbabilities, dominance, consecutive_even, consecutive_odd } =
        pro_trader;

    const probs = calculateProbabilities();

    const addBot = () => {
        pro_trader.bots.push({
            id: Date.now().toString(),
            name: `Bot ${pro_trader.bots.length + 1}`,
            logic: 'Even/Odd',
            symbol: pro_trader.symbol,
            ticks: 25,
            stake: 1,
            stake_type: 'Fixed',
            status: 'Idle',
            trades: 0,
            wins: 0,
            losses: 0,
            last_action: 'Bot initialized',
        });
    };

    return (
        <div className='autotrading'>
            <MarketOverview />

            <div className='autotrading__header'>
                <div className='session-info'>
                    <div className='info-stat'>
                        <span className='label'>Session Profit</span>
                        <span className={`value ${session_profit >= 0 ? 'win' : 'loss'}`}>
                            {session_profit.toFixed(2)} USD
                        </span>
                    </div>
                </div>
                <div className='global-actions'>
                    <button className='btn-add-bot' onClick={addBot}>
                        + ADD AUTOBOT
                    </button>
                    <button className='btn-stop-all' onClick={() => bots.forEach(b => (b.status = 'Idle'))}>
                        STOP ALL
                    </button>
                </div>
            </div>

            <div className='autotrading__bots-grid'>
                {bots.map(bot => (
                    <div key={bot.id} className={`bot-card status-${bot.status.toLowerCase()}`}>
                        <div className='bot-header'>
                            <div className='title-section'>
                                <span className='bot-name'>{bot.name}</span>
                                <span className={`status-pill ${bot.status.toLowerCase()}`}>{bot.status}</span>
                            </div>
                            <button
                                className='btn-close'
                                onClick={() => (pro_trader.bots = pro_trader.bots.filter(b => b.id !== bot.id))}
                            >
                                ×
                            </button>
                        </div>

                        <div className='bot-config'>
                            <div className='config-item'>
                                <label>Market</label>
                                <select value={bot.symbol} onChange={e => (bot.symbol = e.target.value)}>
                                    {markets
                                        .flatMap(g => g.items)
                                        .map(m => (
                                            <option key={m.value} value={m.value}>
                                                {m.label}
                                            </option>
                                        ))}
                                </select>
                            </div>
                            <div className='config-item'>
                                <label>Ticks</label>
                                <select
                                    value={bot.ticks}
                                    onChange={e => (bot.ticks = parseInt(e.target.value) as 10 | 25 | 50 | 100)}
                                >
                                    <option value='10'>10 Ticks</option>
                                    <option value='25'>25 Ticks</option>
                                    <option value='50'>50 Ticks</option>
                                    <option value='100'>100 Ticks</option>
                                </select>
                            </div>
                            <div className='config-item'>
                                <label>Logic</label>
                                <select value={bot.logic} onChange={e => (bot.logic = e.target.value as TProBotLogic)}>
                                    <option value='Even/Odd'>Even/Odd</option>
                                    <option value='Over/Under'>Over/Under</option>
                                    <option value='Fast Probability'>Fast Probability</option>
                                </select>
                            </div>
                            <div className='config-item'>
                                <label>Stake ({bot.stake_type === 'Fixed' ? 'USD' : '%'})</label>
                                <input
                                    type='number'
                                    value={bot.stake}
                                    onChange={e => (bot.stake = parseFloat(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className='bot-analysis'>
                            <div className='analysis-row'>
                                <span>Dominance:</span>
                                <span className={`val ${dominance.toLowerCase()}`}>{dominance}</span>
                            </div>
                            <div className='analysis-row'>
                                <span>Streaks:</span>
                                <span className='val'>
                                    E:{consecutive_even} | O:{consecutive_odd}
                                </span>
                            </div>
                            <div className='analysis-row'>
                                <span>Signal Prob:</span>
                                <span className='val'>
                                    {(bot.logic === 'Even/Odd'
                                        ? dominance === 'EVEN'
                                            ? probs.even
                                            : probs.odd
                                        : probs.over > probs.under
                                          ? probs.over
                                          : probs.under
                                    ).toFixed(1)}
                                    %
                                </span>
                            </div>
                        </div>

                        <div className='bot-footer'>
                            <div className='footer-stats'>
                                <span>T: {bot.trades}</span>
                                <span className='win'>W: {bot.wins}</span>
                                <span className='loss'>L: {bot.losses}</span>
                            </div>
                            <div className='footer-actions'>
                                {bot.status === 'Idle' ? (
                                    <button className='btn-start' onClick={() => (bot.status = 'Running')}>
                                        START
                                    </button>
                                ) : (
                                    <button className='btn-stop' onClick={() => (bot.status = 'Idle')}>
                                        STOP
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className='bot-log'>{bot.last_action}</div>
                    </div>
                ))}

                {bots.length === 0 && (
                    <div className='empty-state'>
                        <p>No active Autobots. Add your first bot to start automatic trading.</p>
                        <button className='btn-add-large' onClick={addBot}>
                            + CREATE YOUR FIRST AUTOBOT
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
});

export default Autotrading;
