import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import MarketOverview from './components/market-overview';
import './bulk-trading.scss';

const BulkTrading = observer(() => {
    const { pro_trader } = useStore();
    const { markets } = pro_trader;

    const bulk_markets = markets.flatMap(g => g.items).slice(0, 10);

    return (
        <div className='bulk-trading'>
            <MarketOverview />

            <div className='bulk-trading__content'>
                <div className='bulk-header'>
                    <h3>Bulk Market Execution</h3>
                    <button className='btn-execute-all'>EXECUTE ALL MARKETS</button>
                </div>

                <div className='market-grid'>
                    <table className='bulk-table'>
                        <thead>
                            <tr>
                                <th>Market</th>
                                <th>Price</th>
                                <th>Last Digit</th>
                                <th>Distribution</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bulk_markets.map(market => (
                                <tr key={market.value}>
                                    <td>{market.label}</td>
                                    <td className='price'>---</td>
                                    <td>
                                        <span className='digit-circle'>?</span>
                                    </td>
                                    <td>
                                        <div className='mini-dist'>
                                            <div className='bar' style={{ width: '40%' }}></div>
                                        </div>
                                    </td>
                                    <td>
                                        <button className='btn-buy-mini'>BUY</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
});

export default BulkTrading;
