import React, { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import MarketOverview from './components/market-overview';
import './manual-trader.scss';

const ManualTrader = observer(() => {
    const { pro_trader } = useStore();
    const { stake, setStake, current_price, last_digit, session_profit, executeTrade, is_connected, symbol } =
        pro_trader;
    const [is_executing, setIsExecuting] = useState(false);
    const [last_result, setLastResult] = useState<{ type: string; success: boolean } | null>(null);

    const handleTrade = async (contract_type: string, label: string) => {
        if (is_executing || !is_connected) return;

        setIsExecuting(true);
        setLastResult(null);

        try {
            await executeTrade('Manual', contract_type);
            setLastResult({ type: label, success: true });
        } catch (error) {
            setLastResult({ type: label, success: false });
            console.error('Trade execution failed:', error);
        } finally {
            setIsExecuting(false);
        }
    };

    return (
        <div className='manual-trader'>
            <MarketOverview />

            <div className='manual-trader__content'>
                <div className='trade-card'>
                    <h3>Manual Execution</h3>

                    <div className='session-stats'>
                        <div className='stat'>
                            <span className='label'>Session P/L</span>
                            <span className={`value ${session_profit >= 0 ? 'profit' : 'loss'}`}>
                                {session_profit >= 0 ? '+' : ''}
                                {session_profit.toFixed(2)} USD
                            </span>
                        </div>
                        <div className='stat'>
                            <span className='label'>Market</span>
                            <span className='value'>{symbol}</span>
                        </div>
                    </div>

                    <div className='config-row'>
                        <div className='config-item'>
                            <label>Stake (USD)</label>
                            <input
                                type='number'
                                value={stake}
                                min={0.35}
                                step={0.01}
                                onChange={e => setStake(parseFloat(e.target.value) || 0.35)}
                                disabled={is_executing}
                            />
                        </div>
                        <div className='config-item'>
                            <label>Duration (Ticks)</label>
                            <select defaultValue='1' disabled={is_executing}>
                                <option value='1'>1 Tick</option>
                                <option value='3'>3 Ticks</option>
                                <option value='5'>5 Ticks</option>
                            </select>
                        </div>
                    </div>

                    <div className='action-buttons'>
                        <button
                            className={`btn-buy btn-rise ${is_executing ? 'loading' : ''}`}
                            onClick={() => handleTrade('CALL', 'RISE')}
                            disabled={is_executing || !is_connected}
                        >
                            {is_executing ? '...' : 'RISE'}
                        </button>
                        <button
                            className={`btn-buy btn-fall ${is_executing ? 'loading' : ''}`}
                            onClick={() => handleTrade('PUT', 'FALL')}
                            disabled={is_executing || !is_connected}
                        >
                            {is_executing ? '...' : 'FALL'}
                        </button>
                    </div>

                    <div className='digit-actions'>
                        <button
                            className={`btn-buy btn-even ${is_executing ? 'loading' : ''}`}
                            onClick={() => handleTrade('DIGITEVEN', 'EVEN')}
                            disabled={is_executing || !is_connected}
                        >
                            {is_executing ? '...' : 'EVEN'}
                        </button>
                        <button
                            className={`btn-buy btn-odd ${is_executing ? 'loading' : ''}`}
                            onClick={() => handleTrade('DIGITODD', 'ODD')}
                            disabled={is_executing || !is_connected}
                        >
                            {is_executing ? '...' : 'ODD'}
                        </button>
                    </div>

                    {last_result && (
                        <div className={`result-feedback ${last_result.success ? 'success' : 'error'}`}>
                            {last_result.success
                                ? `✓ ${last_result.type} trade placed successfully!`
                                : `✗ ${last_result.type} trade failed`}
                        </div>
                    )}
                </div>

                <div className='info-card'>
                    <h3>Current Market State</h3>
                    <div className='state-item'>
                        <span>Price:</span>
                        <span className='value'>{current_price}</span>
                    </div>
                    <div className='state-item'>
                        <span>Last Digit:</span>
                        <span className={`digit-badge digit--${last_digit}`}>{last_digit ?? '-'}</span>
                    </div>
                    <div className='status-indicator'>
                        <div className={`pulse ${is_connected ? '' : 'offline'}`}></div>
                        <span>{is_connected ? 'Live Feed Connected' : 'Connecting...'}</span>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default ManualTrader;
