const ProgressBar = ({isProgress, mode = "spinner"}) => {
    return (
        <>
            {isProgress && (
                <div className={`progress progress-${mode}`}>
                    <div className='progress-card'>
                        <div className='progress-spinner'></div>
                        <div className='progress-line'></div>
                        <div className='progress-dots'>
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default ProgressBar;
