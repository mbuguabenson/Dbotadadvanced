import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';
import Autotrading from './autotrading';
import BulkTrading from './bulk-trading';
import ManualTrader from './manual-trader';
import Speedbot from './speedbot';
import './pro-trader.scss';

const ProTrader = observer(() => {
    const { pro_trader } = useStore();
    const { active_sub_tab, setActiveSubTab } = pro_trader;

    const renderContent = () => {
        switch (active_sub_tab) {
            case 'Speedbot':
                return <Speedbot />;
            case 'Manual':
                return <ManualTrader />;
            case 'Autotrading':
                return <Autotrading />;
            case 'Bulk':
                return <BulkTrading />;
            default:
                return <Speedbot />;
        }
    };

    return (
        <div className='pro-trader'>
            <div className='pro-trader__tabs'>
                {(['Speedbot', 'Manual', 'Autotrading', 'Bulk'] as const).map(tab => (
                    <button
                        key={tab}
                        className={`pro-trader__tab-btn ${active_sub_tab === tab ? 'active' : ''}`}
                        onClick={() => setActiveSubTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </div>
            <div className='pro-trader__content'>{renderContent()}</div>
        </div>
    );
});

export default ProTrader;
