import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import MarketOverview from './components/market-overview';
import './speedbot.scss';

const Speedbot = observer(() => {
    const { pro_trader } = useStore();
    const { calculateProbabilities, dominance, consecutive_even, consecutive_odd, first_digit_stats } = pro_trader;

    const probs = calculateProbabilities();

    return (
        <div className='speedbot'>
            <MarketOverview />

            <div className='speedbot__analytics'>
                <div className='analytics-card dominance-card'>
                    <h3>Market Dominance</h3>
                    <div className={`dominance-indicator ${dominance.toLowerCase()}`}>
                        <span className='dominance-text'>{dominance} DOMINANT</span>
                        <div className='glow-effect'></div>
                    </div>
                    <div className='streaks'>
                        <div className='streak-item'>
                            <span>Even Streak:</span>
                            <span className='value'>{consecutive_even}</span>
                        </div>
                        <div className='streak-item'>
                            <span>Odd Streak:</span>
                            <span className='value'>{consecutive_odd}</span>
                        </div>
                    </div>
                </div>

                <div className='analytics-card probability-card'>
                    <h3>Probability Analysis</h3>
                    <div className='prob-wrapper'>
                        <div className='prob-item'>
                            <div className='label-row'>
                                <span>EVEN / ODD</span>
                                <span>
                                    {probs.even.toFixed(1)}% / {probs.odd.toFixed(1)}%
                                </span>
                            </div>
                            <div className='dual-bar'>
                                <div className='bar even' style={{ width: `${probs.even}%` }}></div>
                                <div className='bar odd' style={{ width: `${probs.odd}%` }}></div>
                            </div>
                        </div>

                        <div className='prob-item'>
                            <div className='label-row'>
                                <span>UNDER (0-3) / OVER (6-9)</span>
                                <span>
                                    {probs.under.toFixed(1)}% / {probs.over.toFixed(1)}%
                                </span>
                            </div>
                            <div className='dual-bar'>
                                <div className='bar under' style={{ width: `${probs.under}%` }}></div>
                                <div className='bar over' style={{ width: `${probs.over}%` }}></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className='analytics-card distribution-card'>
                    <h3>First Digit Distribution</h3>
                    <div className='dist-grid'>
                        {first_digit_stats
                            .filter(s => s.digit > 0)
                            .map(stat => (
                                <div key={stat.digit} className='dist-item'>
                                    <span className='digit'>{stat.digit}</span>
                                    <div className='dist-bar-wrapper'>
                                        <div
                                            className='dist-bar'
                                            style={{ height: `${Math.max(5, stat.percentage)}%` }}
                                        ></div>
                                    </div>
                                    <span className='percent'>{stat.percentage.toFixed(0)}%</span>
                                </div>
                            ))}
                    </div>
                </div>
            </div>

            <div className='speedbot__controls'>
                <button className='btn-speed-trade'>EXECUTE SPEED TRADE</button>
            </div>
        </div>
    );
});

export default Speedbot;
