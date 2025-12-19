import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import './market-overview.scss';

const MarketOverview = observer(() => {
    const { pro_trader, app } = useStore();
    const { symbol, setSymbol, current_price, last_digit, markets, updateDigitStats } = pro_trader;
    const ticks_service = app.api_helpers_store?.ticks_service;

    useEffect(() => {
        if (!ticks_service || !symbol) return;

        let is_mounted = true;
        let listenerKey: string | null = null;

        const monitorTicks = async () => {
            const callback = (ticks: { quote: string | number }[]) => {
                if (is_mounted && ticks && ticks.length > 0) {
                    const latest = ticks[ticks.length - 1];
                    const last_digits = ticks.slice(-100).map(t => {
                        const quote_str = String(t.quote);
                        return parseInt(quote_str[quote_str.length - 1]);
                    });
                    updateDigitStats(last_digits, latest.quote);
                }
            };

            listenerKey = await ticks_service.monitor({ symbol, callback });
        };

        monitorTicks();

        return () => {
            is_mounted = false;
            if (listenerKey) ticks_service.stopMonitor({ symbol, key: listenerKey });
        };
    }, [symbol, ticks_service, updateDigitStats]);

    return (
        <div className='market-overview'>
            <div className='market-overview__header'>
                <div className='market-overview__selector'>
                    <label>Select Market</label>
                    <select value={symbol} onChange={e => setSymbol(e.target.value)}>
                        {markets.map(group => (
                            <optgroup key={group.group} label={group.group}>
                                {group.items.map(item => (
                                    <option key={item.value} value={item.value}>
                                        {item.label}
                                    </option>
                                ))}
                            </optgroup>
                        ))}
                    </select>
                </div>
                <div className='market-overview__price-card'>
                    <span className='label'>Current Price</span>
                    <span className='price'>{current_price}</span>
                </div>
                <div className='market-overview__digit-card'>
                    <span className='label'>Last Digit</span>
                    <span className={`digit digit--${last_digit}`}>{last_digit}</span>
                </div>
            </div>
        </div>
    );
});

export default MarketOverview;
