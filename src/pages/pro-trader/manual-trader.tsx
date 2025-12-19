import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import MarketOverview from './components/market-overview';
import './manual-trader.scss';

const ManualTrader = observer(() => {
    const { pro_trader } = useStore();
    const { stake, setStake, current_price, last_digit } = pro_trader;

    return (
        <div className='manual-trader'>
            <MarketOverview />

            <div className='manual-trader__content'>
                <div className='trade-card'>
                    <h3>Manual Execution</h3>

                    <div className='config-row'>
                        <div className='config-item'>
                            <label>Stake (USD)</label>
                            <input type='number' value={stake} onChange={e => setStake(parseFloat(e.target.value))} />
                        </div>
                        <div className='config-item'>
                            <label>Duration (Ticks)</label>
                            <select defaultValue='1'>
                                <option value='1'>1 Tick</option>
                                <option value='3'>3 Ticks</option>
                                <option value='5'>5 Ticks</option>
                            </select>
                        </div>
                    </div>

                    <div className='action-buttons'>
                        <button className='btn-buy btn-rise'>RISE</button>
                        <button className='btn-buy btn-fall'>FALL</button>
                    </div>

                    <div className='digit-actions'>
                        <button className='btn-buy btn-even'>EVEN</button>
                        <button className='btn-buy btn-odd'>ODD</button>
                    </div>
                </div>

                <div className='info-card'>
                    <h3>Current Market State</h3>
                    <div className='state-item'>
                        <span>Price:</span>
                        <span className='value'>{current_price}</span>
                    </div>
                    <div className='state-item'>
                        <span>Last Digit:</span>
                        <span className={`digit-badge digit--${last_digit}`}>{last_digit}</span>
                    </div>
                    <div className='status-indicator'>
                        <div className='pulse'></div>
                        <span>Live Feed Connected</span>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default ManualTrader;
